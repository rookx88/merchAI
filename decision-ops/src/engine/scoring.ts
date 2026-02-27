import { clamp, normalize, twoDecimal } from "./normalize";
import { Store, StoreSku, RecommendationRow, Mode } from "../schemas/v1";

export type ScoredSku = StoreSku & {
  scores: {
    profit_impact_score: number;
    demand_confidence_score: number;
    availability_risk_score: number;
    labor_efficiency_score: number;
    brand_fit_score: number;
    inventory_risk_score: number;
  };
  expected_margin_lift: number;
  priority_score: number;
  expected_units_to_move: number;
  required_labor_minutes: number;
  reasons: string[];
  tradeoffs: string[];
};

const MODE_WEIGHTS: Record<Mode, { profit: number; demand: number; availability: number; labor: number; brand: number; inventory: number }> = {
  balanced: {
    profit: 0.30,
    demand: 0.20,
    availability: 0.20,
    labor: 0.15,
    brand: 0.10,
    inventory: 0.05,
  },
  margin: {
    profit: 0.55,
    demand: 0.15,
    availability: 0.12,
    labor: 0.10,
    brand: 0.08,
    inventory: 0.00,
  },
  availability: {
    profit: 0.15,
    demand: 0.25,
    availability: 0.40,
    labor: 0.10,
    brand: 0.05,
    inventory: 0.05,
  },
  labor: {
    profit: 0.20,
    demand: 0.10,
    availability: 0.10,
    labor: 0.50,
    brand: 0.05,
    inventory: 0.05,
  },
};

function getModesWeights(mode: Mode) {
  return MODE_WEIGHTS[mode];
}

function buildScored(store: Store, mode: Mode): ScoredSku[] {
  const categoryCounts = new Map<string, number>();
  for (const sku of store.skus) {
    categoryCounts.set(sku.category, (categoryCounts.get(sku.category) ?? 0) + 1);
  }
  const total = store.skus.length || 1;
  const targetShare = 1 / categoryCounts.size;

  return store.skus.map((sku) => {
    // Expected incremental units are a deterministic proxy of uplift opportunity.
    const incrementalUnitsCore =
      sku.sell_through_rate * 60 +
      Math.max(0, (1 - sku.floor_exposure_ratio)) * 30 +
      Math.min(sku.inventory_backroom_units, 200) * 0.15;

    const expected_margin_lift = twoDecimal(incrementalUnitsCore * sku.margin_per_unit);

    const profit_impact_score = twoDecimal(
      clamp(
        0.55 * normalize(sku.margin_per_unit, 0, 80) +
          0.3 * clamp(incrementalUnitsCore, 0, 120) / 120 * 100 +
          0.15 * normalize(sku.sell_through_rate, 0, 1),
      )
    );

    const demand_confidence_score = twoDecimal(
      clamp(
        0.7 * normalize(sku.sell_through_rate, 0, 1) +
          0.3 * normalize(Math.log1p(sku.recent_units_sold_7d), 0, 8),
      )
    );

    const floorDepthRatio = sku.inventory_floor_units / Math.max(1, sku.inventory_floor_units + sku.inventory_backroom_units);
    const availability_risk_score = twoDecimal(
      clamp(
        0.5 * clamp((1 - floorDepthRatio) * 100) +
          0.35 * normalize(sku.sell_through_rate, 0, 1) +
          0.15 * normalize(sku.inventory_days_on_hand, 0, 60),
      )
    );

    const laborEfficiencyBase = sku.restock_labor_minutes > 0
      ? (expected_margin_lift / sku.restock_labor_minutes) * 2
      : 0;
    const labor_efficiency_score = twoDecimal(
      clamp(
        0.65 * normalize(laborEfficiencyBase, 0, 120) +
          0.35 * (100 - normalize(Math.max(0, sku.restock_labor_minutes), 5, 120)),
      )
    );

    const overExposurePenalty = Math.abs(sku.floor_exposure_ratio - 0.35) * 100;
    const categorySharePenalty = Math.abs((categoryCounts.get(sku.category) ?? 0) / total - targetShare) * 220;
    const brand_fit_score = twoDecimal(
      clamp(
        100 - overExposurePenalty * 0.7 - categorySharePenalty,
      )
    );

    const slowMovingPenalty = Math.max(0, 100 - normalize(sku.sell_through_rate, 0, 1)) * 0.5;
    const inventory_depth = Math.log1p(sku.inventory_backroom_units + sku.inventory_floor_units);
    const inventory_risk_score = twoDecimal(
      clamp(
        0.6 * normalize(Math.min(inventory_depth, 9), 0, 9) +
          0.4 * slowMovingPenalty,
      )
    );

    const reasons = topReasons({
      profit: profit_impact_score,
      demand: demand_confidence_score,
      availability: availability_risk_score,
      labor: labor_efficiency_score,
      brand: brand_fit_score,
      inventory: inventory_risk_score,
    });

    const tradeoff = bottomOne({
      profit: profit_impact_score,
      demand: demand_confidence_score,
      availability: availability_risk_score,
      labor: labor_efficiency_score,
      brand: brand_fit_score,
      inventory: inventory_risk_score,
    });

    const weights = getModesWeights(mode);
    const priority_score = twoDecimal(
      weights.profit * profit_impact_score +
      weights.demand * demand_confidence_score +
      weights.availability * availability_risk_score +
      weights.labor * labor_efficiency_score +
      weights.brand * brand_fit_score +
      weights.inventory * inventory_risk_score
    );

    const expected_units_to_move = twoDecimal(Math.min(500, Math.max(1, sku.inventory_backroom_units * (0.5 + sku.sell_through_rate))));

    return {
      ...sku,
      expected_margin_lift,
      expected_units_to_move,
      required_labor_minutes: sku.restock_labor_minutes,
      scores: {
        profit_impact_score,
        demand_confidence_score,
        availability_risk_score,
        labor_efficiency_score,
        brand_fit_score,
        inventory_risk_score,
      },
      priority_score,
      reasons,
      tradeoffs: tradeoff,
    };
  });
}

function topReasons(scores: Record<string, number>): string[] {
  const sorted = Object.entries(scores)
    .map(([k, v]) => ({ k, v }))
    .sort((a, b) => b.v - a.v);

  return sorted.slice(0, 2).map((entry) => labelFromKey(entry.k));
}

function bottomOne(scores: Record<string, number>): string[] {
  const sorted = Object.entries(scores)
    .map(([k, v]) => ({ k, v }))
    .sort((a, b) => a.v - b.v);
  return [labelFromKey(sorted[0]?.k ?? "labor")];
}

function labelFromKey(key: string): string {
  switch (key) {
    case "profit":
      return "Profit lift potential";
    case "demand":
      return "Demand confidence";
    case "availability":
      return "Availability risk sensitivity";
    case "labor":
      return "Labor efficiency";
    case "brand":
      return "Brand/floor balance";
    case "inventory":
      return "Inventory risk profile";
    default:
      return key;
  }
}

function mapOutput(record: ScoredSku): RecommendationRow {
  return {
    sku: record.sku,
    priority_score: record.priority_score,
    expected_margin_lift: record.expected_margin_lift,
    profit_impact_score: record.scores.profit_impact_score,
    demand_confidence_score: record.scores.demand_confidence_score,
    availability_risk_score: record.scores.availability_risk_score,
    labor_efficiency_score: record.scores.labor_efficiency_score,
    brand_fit_score: record.scores.brand_fit_score,
    inventory_risk_score: record.scores.inventory_risk_score,
    reasons: record.reasons,
    tradeoffs: record.tradeoffs,
    units_to_move: record.expected_units_to_move,
    required_labor_minutes: record.required_labor_minutes,
  };
}

export function buildRecommendations(store: Store, mode: Mode): ScoredSku[] {
  return buildScored(store, mode);
}

export function rankRecommendations(items: ScoredSku[]): ScoredSku[] {
  return [...items].sort((a, b) => {
    if (b.priority_score !== a.priority_score) return b.priority_score - a.priority_score;
    return a.sku.localeCompare(b.sku);
  });
}

export function makeOutputRows(items: ScoredSku[]): RecommendationRow[] {
  return items.map(mapOutput);
}
