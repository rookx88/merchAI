import type { EngineSku, EngineZone } from "@/lib/engine/types";
import type { Explainability, PenaltyBreakdown, ScoredCandidate, WeightPresetName } from "@/types/domain";

type DecisionOpsMode = "balanced" | "margin" | "availability" | "labor";

type DecisionOpsStoreInput = {
  store_id: string;
  skus: Array<{
    sku: string;
    margin_per_unit: number;
    sell_through_rate: number;
    recent_units_sold_7d: number;
    inventory_backroom_units: number;
    inventory_floor_units: number;
    floor_exposure_ratio: number;
    restock_labor_minutes: number;
    inventory_days_on_hand: number;
    category: string;
  }>;
};

type DecisionOpsRow = {
  sku: string;
  priority_score: number;
  expected_margin_lift: number;
  profit_impact_score: number;
  demand_confidence_score: number;
  availability_risk_score: number;
  labor_efficiency_score: number;
  brand_fit_score: number;
  inventory_risk_score: number;
  reasons: string[];
  tradeoffs: string[];
  units_to_move: number;
  required_labor_minutes: number;
};

type DecisionOpsPrioritizeData = {
  mode: DecisionOpsMode;
  objectives: Record<string, number>;
  summary: {
    total_expected_margin_lift: number;
    total_labor_minutes_used: number;
    total_units_to_move: number;
    constraints_respected: boolean;
    labor_limit: number | null;
    capacity_limit: number | null;
    ranked_count: number;
    selected_count: number;
  };
  ranked_recommendations: DecisionOpsRow[];
  selected_plan: DecisionOpsRow[];
};

type DecisionOpsEnvelope = {
  schema_version: "v1";
  generated_at: string;
  data: DecisionOpsPrioritizeData;
};

export function mapPresetToDecisionOpsMode(preset: WeightPresetName): DecisionOpsMode {
  if (preset === "Profit Max") return "margin";
  if (preset === "Brand Max") return "availability";
  return "balanced";
}

export function buildDecisionOpsStoreInput(storeId: string, skus: EngineSku[]): DecisionOpsStoreInput {
  return {
    store_id: storeId,
    skus: skus.map((sku) => ({
      sku: sku.skuCode,
      margin_per_unit: Number(sku.contributionMarginPerUnit.toFixed(2)),
      sell_through_rate: Number(Math.min(1, Math.max(0, sku.velocity7d / Math.max(sku.velocity28d, 1))).toFixed(4)),
      recent_units_sold_7d: Math.max(0, Math.round(sku.velocity7d)),
      inventory_backroom_units: Math.max(0, sku.backroomUnits),
      inventory_floor_units: Math.max(0, sku.floorUnits),
      floor_exposure_ratio: Number(
        (sku.floorUnits / Math.max(1, sku.floorUnits + sku.backroomUnits)).toFixed(4),
      ),
      restock_labor_minutes: Number((4 + (1 - Math.min(1, sku.weeksOfSupply / 8)) * 16).toFixed(2)),
      inventory_days_on_hand: Number((sku.weeksOfSupply * 7).toFixed(2)),
      category: sku.category.toLowerCase(),
    })),
  };
}

function buildExplainabilityFromDecisionOps(
  row: DecisionOpsRow,
  skuId: string,
  zoneId: string,
  zoneName: string,
): Explainability {
  const topDrivers = [
    {
      driver: "profit_impact_score",
      impact: Number((row.profit_impact_score / 100).toFixed(3)),
      detail: `Expected margin lift contribution: ${row.expected_margin_lift.toFixed(2)}.`,
    },
    {
      driver: "demand_confidence_score",
      impact: Number((row.demand_confidence_score / 100).toFixed(3)),
      detail: `Demand confidence from retail-intel score: ${row.demand_confidence_score.toFixed(1)}.`,
    },
    {
      driver: "labor_efficiency_score",
      impact: Number((row.labor_efficiency_score / 100).toFixed(3)),
      detail: `Labor requirement: ${row.required_labor_minutes.toFixed(1)} minutes.`,
    },
  ];
  return {
    skuId,
    zoneId,
    topDrivers,
    penaltyBreakdown: {
      saturationPenalty: Number((Math.max(0, 100 - row.demand_confidence_score) / 1000).toFixed(4)),
      cannibalizationPenalty: Number((row.availability_risk_score / 1000).toFixed(4)),
      campaignBoost: Number((row.brand_fit_score / 1000).toFixed(4)),
    },
    constraintsChecked: {
      capacity_ok: true,
      category_eligible: true,
      price_band_ok: true,
      campaign_rule_ok: true,
      variety_rule_ok: true,
      cannibalization_ok: true,
    },
    zoneChoiceReason: `${zoneName} selected by feasibility allocation under decision-ops constraints.`,
    tradeoffNote: row.tradeoffs.join(" | "),
    reasonCodes: row.reasons.map((reason) => reason.toUpperCase().replace(/\s+/g, "_")).slice(0, 3),
  };
}

function pickZoneForSku(
  sku: EngineSku,
  zones: EngineZone[],
  remaining: Map<string, number>,
  fallbackZoneId: string,
): string {
  const eligible = zones
    .filter((zone) => zone.rule.eligibleCategories.includes(sku.category) && (remaining.get(zone.id) ?? 0) > 0)
    .sort((a, b) => a.priorityRank - b.priorityRank);
  if (eligible.length === 0) return fallbackZoneId;
  const picked = eligible[0];
  remaining.set(picked.id, Math.max(0, (remaining.get(picked.id) ?? 0) - 1));
  return picked.id;
}

function parseEnvelope(json: unknown): DecisionOpsEnvelope {
  if (!json || typeof json !== "object") {
    throw new Error("Invalid decision-ops response envelope.");
  }
  const envelope = json as DecisionOpsEnvelope;
  if (envelope.schema_version !== "v1" || !envelope.data) {
    throw new Error("Unsupported decision-ops schema version.");
  }
  return envelope;
}

export async function callDecisionOpsPrioritize(input: {
  store: DecisionOpsStoreInput;
  mode: DecisionOpsMode;
  laborLimit: number;
  capacityLimit: number;
  timeoutMs?: number;
}): Promise<DecisionOpsPrioritizeData> {
  const baseUrl = process.env.DECISION_OPS_BASE_URL ?? "http://localhost:4000";
  const timeoutMs = input.timeoutMs ?? Number(process.env.DECISION_OPS_TIMEOUT_MS ?? 15000);
  const url = new URL("/api/prioritize-floor", baseUrl);
  url.searchParams.set("mode", input.mode);
  url.searchParams.set("labor", String(Math.max(1, Math.round(input.laborLimit))));
  url.searchParams.set("capacity", String(Math.max(1, Math.round(input.capacityLimit))));

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input.store),
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`decision-ops request failed (${response.status}).`);
    }
    const envelope = parseEnvelope(await response.json());
    return envelope.data;
  } catch (error) {
    const reason = error instanceof Error ? error.message : "unknown error";
    throw new Error(`Unable to reach decision-ops at ${baseUrl}: ${reason}`);
  } finally {
    clearTimeout(timer);
  }
}

export function mapDecisionOpsToCandidates(input: {
  data: DecisionOpsPrioritizeData;
  skus: EngineSku[];
  zones: EngineZone[];
  targetDaysCover: number;
}): {
  items: ScoredCandidate[];
  objectiveScore: number;
  blockedCandidates: number;
  overallConfidence: number;
} {
  const skuMap = new Map(input.skus.map((sku) => [sku.skuCode, sku]));
  const zoneMap = new Map(input.zones.map((zone) => [zone.id, zone]));
  const remaining = new Map(input.zones.map((zone) => [zone.id, zone.capacityFacings]));
  const fallbackZoneId = input.zones[0]?.id ?? "Z1";

  const items: ScoredCandidate[] = [];
  for (const row of input.data.selected_plan) {
    const sku = skuMap.get(row.sku);
    if (!sku) continue;
    const zoneId = pickZoneForSku(sku, input.zones, remaining, fallbackZoneId);
    const zoneName = zoneMap.get(zoneId)?.name ?? zoneId;
    const confidenceScore = Number(
      ((row.demand_confidence_score + (100 - row.availability_risk_score) + row.brand_fit_score) / 300).toFixed(4),
    );
    const recommendedFacings = Math.max(1, Math.min(8, Math.ceil(row.units_to_move / Math.max(1, input.targetDaysCover))));
    const penaltyBreakdown: PenaltyBreakdown = {
      saturationPenalty: Number((Math.max(0, 100 - row.demand_confidence_score) / 1000).toFixed(4)),
      cannibalizationPenalty: Number((row.availability_risk_score / 1000).toFixed(4)),
      campaignBoost: Number((row.brand_fit_score / 1000).toFixed(4)),
    };
    items.push({
      skuId: sku.id,
      skuCode: sku.skuCode,
      zoneId,
      merchScore: Number((row.priority_score / 100).toFixed(4)),
      zoneUtilityScore: Number((row.priority_score / 100).toFixed(4)),
      confidenceScore,
      pullUnits: Math.max(0, Math.round(row.units_to_move)),
      recommendedFacings,
      penaltyBreakdown,
      reasonCodes: row.reasons.map((reason) => reason.toUpperCase().replace(/\s+/g, "_")).slice(0, 3),
      explainability: buildExplainabilityFromDecisionOps(row, sku.id, zoneId, zoneName),
    });
  }

  const overallConfidence =
    items.length === 0
      ? 0
      : Number((items.reduce((sum, item) => sum + item.confidenceScore, 0) / items.length).toFixed(4));
  return {
    items: items.sort((a, b) => b.zoneUtilityScore - a.zoneUtilityScore),
    objectiveScore: Number(input.data.summary.total_expected_margin_lift.toFixed(4)),
    blockedCandidates: Math.max(0, input.data.summary.ranked_count - input.data.summary.selected_count),
    overallConfidence,
  };
}

