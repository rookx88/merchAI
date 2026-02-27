import { prisma } from "@/lib/prisma";
import { simulateScenario } from "@/lib/engine/simulator";
import {
  buildDecisionOpsStoreInput,
  callDecisionOpsPrioritize,
  mapDecisionOpsToCandidates,
  mapPresetToDecisionOpsMode,
} from "@/lib/engine/decisionOpsAdapter";
import { allocateStaffingForRun } from "@/lib/engine/staffingAgent";
import type { EngineSku, EngineZone } from "@/lib/engine/types";
import { createHash } from "node:crypto";
import type { WeightPresetName } from "@/types/domain";

const workflowTransitions: Record<"DRAFT" | "REVIEW" | "PUBLISHED", Array<"DRAFT" | "REVIEW" | "PUBLISHED">> = {
  DRAFT: ["REVIEW"],
  REVIEW: ["PUBLISHED"],
  PUBLISHED: [],
};

export function canTransitionRunStatus(
  from: "DRAFT" | "REVIEW" | "PUBLISHED",
  to: "DRAFT" | "REVIEW" | "PUBLISHED",
) {
  return workflowTransitions[from].includes(to);
}

export function summarizeFeedbackSignals(
  feedbackRows: Array<{ zoneId: string; skuId: string; notExecutedReason: string | null }>,
) {
  const noSpaceZones = new Set(
    feedbackRows.filter((f) => f.notExecutedReason?.toLowerCase().includes("zone")).map((f) => f.zoneId),
  );
  const missingSkuIds = new Set(
    feedbackRows.filter((f) => f.notExecutedReason?.toLowerCase().includes("find")).map((f) => f.skuId),
  );
  return { noSpaceZones, missingSkuIds };
}

async function getEngineInputs(): Promise<{ skus: EngineSku[]; zones: EngineZone[] }> {
  const [rawSkus, rawZones, rawRules] = await Promise.all([
    prisma.sku.findMany({
      include: { inventoryPosition: true, salesMetric: true },
    }),
    prisma.zone.findMany(),
    prisma.zoneRule.findMany(),
  ]);

  const ruleMap = new Map(
    rawRules.map((r) => [
      r.zoneId,
      {
        zoneId: r.zoneId,
        eligibleCategories: r.eligibleCategories as string[],
        minPrice: r.minPrice,
        maxPrice: r.maxPrice,
        requiredCampaignTags: r.requiredCampaignTags as string[],
        campaignPriorityWeight: r.campaignPriorityWeight,
        minDistinctSkus: r.minDistinctSkus,
        maxSameBrandAdjacent: r.maxSameBrandAdjacent,
      },
    ]),
  );

  const zones: EngineZone[] = rawZones
    .map((z) => ({
      id: z.id,
      name: z.name,
      capacityFacings: z.capacityFacings,
      priorityRank: z.priorityRank,
      zoneType: z.zoneType,
      rule: ruleMap.get(z.id)!,
    }))
    .filter((z) => Boolean(z.rule));

  const skus: EngineSku[] = rawSkus
    .filter((s) => s.inventoryPosition && s.salesMetric)
    .map((s) => ({
      id: s.id,
      skuCode: s.skuCode,
      name: s.name,
      brand: s.brand,
      category: s.category,
      subCategory: s.subCategory,
      price: s.price,
      grossMarginPct: s.grossMarginPct,
      contributionMarginPerUnit: s.contributionMarginPerUnit,
      markdownRisk: s.markdownRisk,
      campaignTags: s.campaignTags as string[],
      storyGroup: s.storyGroup,
      backroomUnits: s.inventoryPosition!.backroomUnits,
      floorUnits: s.inventoryPosition!.floorUnits,
      velocity7d: s.salesMetric!.velocity7d,
      velocity28d: s.salesMetric!.velocity28d,
      trendRatio: s.salesMetric!.trendRatio,
      weeksOfSupply: s.salesMetric!.weeksOfSupply,
    }));

  return { skus, zones };
}

function deriveDecisionOpsLimits(skus: EngineSku[], zones: EngineZone[], targetDaysCover: number) {
  const baseLabor = Math.max(180, Math.round(skus.length * 6));
  const baseCapacity = Math.max(
    100,
    Math.round(
      zones.reduce((sum, zone) => sum + zone.capacityFacings, 0) * Math.max(1, Math.min(7, targetDaysCover)),
    ),
  );
  return { laborLimit: baseLabor, capacityLimit: baseCapacity };
}

function stableInputHash(params: {
  storeId: string;
  preset: WeightPresetName;
  penaltyPreset: string;
  targetDaysCover: number;
  skus: EngineSku[];
  zones: EngineZone[];
}): string {
  const payload = JSON.stringify({
    storeId: params.storeId,
    preset: params.preset,
    penaltyPreset: params.penaltyPreset,
    targetDaysCover: params.targetDaysCover,
    skus: params.skus
      .map((s) => ({
        id: s.id,
        velocity7d: s.velocity7d,
        markdownRisk: s.markdownRisk,
        backroomUnits: s.backroomUnits,
        floorUnits: s.floorUnits,
      }))
      .sort((a, b) => a.id.localeCompare(b.id)),
    zones: params.zones
      .map((z) => ({ id: z.id, capacityFacings: z.capacityFacings, priorityRank: z.priorityRank }))
      .sort((a, b) => a.id.localeCompare(b.id)),
  });
  return createHash("sha256").update(payload).digest("hex");
}

async function createComputeAlerts(input: {
  runId: string;
  blockedCandidates: number;
  overallConfidence: number;
  status: "DRAFT" | "REVIEW" | "PUBLISHED";
}) {
  const alerts = [];
  if (input.blockedCandidates > 40) {
    alerts.push({
      type: "constraint_blocking",
      severity: "WARNING" as const,
      message: `${input.blockedCandidates} candidate placements were blocked by constraints.`,
      runId: input.runId,
    });
  }
  if (input.overallConfidence < 0.45) {
    alerts.push({
      type: "low_confidence",
      severity: "WARNING" as const,
      message: `Run confidence is low (${input.overallConfidence}). Review before publish.`,
      runId: input.runId,
    });
  }
  if (input.status === "DRAFT") {
    alerts.push({
      type: "approval_required",
      severity: "INFO" as const,
      message: "Run is in DRAFT. Submit for REVIEW before publish.",
      runId: input.runId,
    });
  }
  if (alerts.length > 0) {
    await prisma.alert.createMany({ data: alerts });
  }
}

export async function computeRecommendations(params: {
  storeId: string;
  preset: WeightPresetName;
  penaltyPreset?: "balanced" | "variety_favoring" | "campaign_favoring";
  targetDaysCover: number;
  enforceVariety?: boolean;
  enforceCannibalization?: boolean;
  storeStatus?: "GREEN" | "YELLOW" | "RED";
  allocateStaffing?: boolean;
}) {
  const { skus, zones } = await getEngineInputs();
  const mode = mapPresetToDecisionOpsMode(params.preset);
  const limits = deriveDecisionOpsLimits(skus, zones, params.targetDaysCover);
  const prioritized = await callDecisionOpsPrioritize({
    store: buildDecisionOpsStoreInput(params.storeId, skus),
    mode,
    laborLimit: limits.laborLimit,
    capacityLimit: limits.capacityLimit,
  });
  const optimization = mapDecisionOpsToCandidates({
    data: prioritized,
    skus,
    zones,
    targetDaysCover: params.targetDaysCover,
  });

  const inputHash = stableInputHash({
    storeId: params.storeId,
    preset: params.preset,
    penaltyPreset: params.penaltyPreset ?? "balanced",
    targetDaysCover: params.targetDaysCover,
    skus,
    zones,
  });
  const overallConfidence = optimization.overallConfidence;

  const run = await prisma.recommendationRun.create({
    data: {
      storeId: params.storeId,
      presetName: params.preset,
      penaltyPreset: params.penaltyPreset ?? "balanced",
      objectiveScore: optimization.objectiveScore,
      constraintsViolations: 0,
      status: "DRAFT",
      inputHash,
      algorithmVersion: `decision-ops-${prioritized.mode}-v1`,
      overallConfidence,
    },
  });

  if (optimization.items.length > 0) {
    await prisma.recommendationItem.createMany({
      data: optimization.items.map((item) => ({
        runId: run.id,
        skuId: item.skuId,
        zoneId: item.zoneId,
        recommendedFacings: item.recommendedFacings,
        pullUnits: item.pullUnits,
        merchScore: item.merchScore,
        zoneUtilityScore: item.zoneUtilityScore,
        confidenceScore: item.confidenceScore,
        penaltyBreakdown: item.penaltyBreakdown,
        reasonCodes: item.reasonCodes,
        explainabilityJson: item.explainability,
      })),
    });
  }

  await createComputeAlerts({
    runId: run.id,
    blockedCandidates: optimization.blockedCandidates,
    overallConfidence,
    status: "DRAFT",
  });

  const staffing =
    params.allocateStaffing === false
      ? null
      : await allocateStaffingForRun({
          runId: run.id,
          storeStatus: params.storeStatus ?? "YELLOW",
        });

  return {
    runId: run.id,
    status: run.status,
    overallConfidence,
    objectiveScore: optimization.objectiveScore,
    items: optimization.items,
    blockedCandidates: optimization.blockedCandidates,
    staffing,
  };
}

export async function simulateScenarios(params: {
  scenarios: WeightPresetName[];
  horizonDays: number;
  storeId: string;
}) {
  const { skus } = await getEngineInputs();
  const skuMap = new Map(
    skus.map((s) => [
      s.skuCode,
      {
        skuCode: s.skuCode,
        price: s.price,
        contributionMarginPerUnit: s.contributionMarginPerUnit,
        markdownRisk: s.markdownRisk,
        unitCost: s.price - s.contributionMarginPerUnit,
        velocity7d: s.velocity7d,
      },
    ]),
  );

  const scenarioResults = [];
  for (const scenario of params.scenarios) {
    const result = await computeRecommendations({
      storeId: params.storeId,
      preset: scenario,
      targetDaysCover: params.horizonDays,
      enforceVariety: true,
      enforceCannibalization: true,
      allocateStaffing: false,
    });
    scenarioResults.push(simulateScenario(scenario, result.items, skuMap, params.horizonDays));
  }

  return scenarioResults;
}

export async function submitRunForReview(runId: string) {
  const run = await prisma.recommendationRun.findUnique({ where: { id: runId } });
  if (!run) throw new Error("Run not found");
  if (!canTransitionRunStatus(run.status, "REVIEW")) {
    throw new Error("Only DRAFT runs can be submitted for review");
  }
  return prisma.recommendationRun.update({
    where: { id: runId },
    data: { status: "REVIEW" },
  });
}

export async function approveRun(params: { runId: string; approverId: string; comments?: string }) {
  const run = await prisma.recommendationRun.findUnique({ where: { id: params.runId } });
  if (!run) throw new Error("Run not found");
  if (run.status !== "REVIEW") throw new Error("Run must be in REVIEW");
  return prisma.approval.create({
    data: {
      runId: params.runId,
      approverId: params.approverId,
      status: "APPROVED",
      comments: params.comments,
    },
  });
}

export async function publishRun(runId: string) {
  const run = await prisma.recommendationRun.findUnique({ where: { id: runId } });
  if (!run) throw new Error("Run not found");
  if (!canTransitionRunStatus(run.status, "PUBLISHED")) {
    throw new Error("Run must be in REVIEW before publish");
  }
  const approvalCount = await prisma.approval.count({
    where: { runId, status: "APPROVED" },
  });
  if (approvalCount < 1) throw new Error("At least one manager approval is required");
  return prisma.recommendationRun.update({
    where: { id: runId },
    data: { status: "PUBLISHED" },
  });
}

export async function exportActionSheet(runId: string) {
  const run = await prisma.recommendationRun.findUnique({
    where: { id: runId },
    include: {
      items: {
        include: { sku: true, zone: true },
      },
    },
  });
  if (!run) throw new Error("Run not found");
  if (run.status !== "PUBLISHED") throw new Error("Run must be PUBLISHED before export");
  const rows = run.items
    .filter((item) => item.pullUnits > 0)
    .sort((a, b) => b.zoneUtilityScore - a.zoneUtilityScore)
    .map((item, index) => ({
      priority: index + 1,
      skuCode: item.sku.skuCode,
      zone: item.zone.name,
      pullUnits: item.pullUnits,
      recommendedFacings: item.recommendedFacings,
      confidenceScore: item.confidenceScore,
    }));
  return rows;
}

export async function replanFromFeedback(params: {
  runId: string;
  storeId: string;
  preset: WeightPresetName;
  targetDaysCover: number;
}) {
  const feedbackRows = await prisma.executionFeedback.findMany({
    where: { runId: params.runId, executed: false },
  });
  const { noSpaceZones, missingSkuIds } = summarizeFeedbackSignals(feedbackRows);
  const { skus, zones } = await getEngineInputs();
  const adjustedZones = zones.map((zone) =>
    noSpaceZones.has(zone.id) ? { ...zone, capacityFacings: Math.max(0, zone.capacityFacings - 4) } : zone,
  );
  const adjustedSkus = skus.map((sku) =>
    missingSkuIds.has(sku.id) ? { ...sku, backroomUnits: Math.max(0, sku.backroomUnits - 6) } : sku,
  );
  const mode = mapPresetToDecisionOpsMode(params.preset);
  const limits = deriveDecisionOpsLimits(adjustedSkus, adjustedZones, params.targetDaysCover);
  const baseStore = buildDecisionOpsStoreInput(params.storeId, adjustedSkus);

  const [altAResponse, altBResponse, altCResponse] = await Promise.all([
    callDecisionOpsPrioritize({
      store: baseStore,
      mode,
      laborLimit: limits.laborLimit,
      capacityLimit: limits.capacityLimit,
    }),
    callDecisionOpsPrioritize({
      store: baseStore,
      mode: "labor",
      laborLimit: Math.max(60, Math.round(limits.laborLimit * 0.85)),
      capacityLimit: limits.capacityLimit,
    }),
    callDecisionOpsPrioritize({
      store: baseStore,
      mode: "availability",
      laborLimit: limits.laborLimit,
      capacityLimit: Math.max(40, Math.round(limits.capacityLimit * 0.8)),
    }),
  ]);

  const altA = mapDecisionOpsToCandidates({
    data: altAResponse,
    skus: adjustedSkus,
    zones: adjustedZones,
    targetDaysCover: params.targetDaysCover,
  });
  const altB = mapDecisionOpsToCandidates({
    data: altBResponse,
    skus: adjustedSkus,
    zones: adjustedZones,
    targetDaysCover: params.targetDaysCover,
  });
  const altC = mapDecisionOpsToCandidates({
    data: altCResponse,
    skus: adjustedSkus,
    zones: adjustedZones,
    targetDaysCover: Math.max(4, params.targetDaysCover - 2),
  });

  const variants = [
    { id: "ALT_A", label: "Capacity-adjusted fallback", result: altA },
    { id: "ALT_B", label: "Lower adjacency penalties", result: altB },
    { id: "ALT_C", label: "Shorter cover-days fallback", result: altC },
  ]
    .sort((a, b) => b.result.objectiveScore - a.result.objectiveScore)
    .slice(0, 3)
    .map((variant) => ({
      id: variant.id,
      label: variant.label,
      objectiveScore: variant.result.objectiveScore,
      blockedCandidates: variant.result.blockedCandidates,
      topItems: variant.result.items.slice(0, 10),
    }));

  return {
    basedOnRunId: params.runId,
    variants,
    reasonDelta: {
      zoneFullCount: noSpaceZones.size,
      missingSkuCount: missingSkuIds.size,
    },
  };
}
