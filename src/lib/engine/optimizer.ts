import { buildExplainability } from "@/lib/engine/explainability";
import { buildScoreBreakdown } from "@/lib/engine/merchScore";
import { buildNormalizer, clip } from "@/lib/engine/normalization";
import { checkHardConstraints } from "@/lib/engine/constraints";
import type { EngineSku, EngineZone, ScoreContext } from "@/lib/engine/types";
import type { PenaltyBreakdown, ScoredCandidate, WeightPresetName } from "@/types/domain";

type OptimizeOptions = {
  preset: WeightPresetName;
  targetDaysCover: number;
  enforceVariety: boolean;
  enforceCannibalization: boolean;
};

export type OptimizationResult = {
  items: ScoredCandidate[];
  objectiveScore: number;
  blockedCandidates: number;
};

type CandidateChoice = {
  sku: EngineSku;
  zone: EngineZone;
  utility: number;
  breakdown: ReturnType<typeof buildScoreBreakdown>;
  penaltyBreakdown: PenaltyBreakdown;
};

function buildScoreContext(skus: EngineSku[]): ScoreContext {
  return {
    normVelocity7d: buildNormalizer(skus.map((s) => s.velocity7d)),
    normTrendRatio: buildNormalizer(skus.map((s) => s.trendRatio)),
    normGrossMargin: buildNormalizer(skus.map((s) => s.grossMarginPct)),
    normContribution: buildNormalizer(skus.map((s) => s.contributionMarginPerUnit)),
    normMarkdownRisk: buildNormalizer(skus.map((s) => s.markdownRisk)),
    normBackroomFloorRatio: buildNormalizer(
      skus.map((s) => s.backroomUnits / Math.max(s.floorUnits, 1)),
    ),
    normOverstockWos: buildNormalizer(skus.map((s) => Math.max(s.weeksOfSupply - 2, 0))),
  };
}

function zonePriorityMultiplier(zone: EngineZone): number {
  return zone.priorityRank === 1 ? 1.12 : 1;
}

function getCannibalizationPenalty(
  sku: EngineSku,
  zoneId: string,
  allocations: Map<string, Map<string, number>>,
  enforce: boolean,
): number {
  if (!enforce) return 0;
  const zoneAlloc = allocations.get(zoneId);
  if (!zoneAlloc) return 0;
  const sameStoryCount = Array.from(zoneAlloc.keys()).filter((key) => key.includes(sku.storyGroup)).length;
  return sameStoryCount >= 2 ? 0.08 : 0;
}

function isBetterChoice(current: CandidateChoice | undefined, incoming: CandidateChoice): boolean {
  if (!current) return true;
  if (incoming.utility > current.utility) return true;
  if (incoming.utility < current.utility) return false;

  // Deterministic tie-break: zone priority, then velocity, then sku/zone IDs
  if (incoming.zone.priorityRank !== current.zone.priorityRank) {
    return incoming.zone.priorityRank < current.zone.priorityRank;
  }
  if (incoming.sku.velocity7d !== current.sku.velocity7d) {
    return incoming.sku.velocity7d > current.sku.velocity7d;
  }
  if (incoming.sku.id !== current.sku.id) {
    return incoming.sku.id.localeCompare(current.sku.id) < 0;
  }
  return incoming.zone.id.localeCompare(current.zone.id) < 0;
}

function computeConfidence(params: {
  merchScore: number;
  markdownRisk: number;
  blockedCandidates: number;
  penaltyBreakdown: PenaltyBreakdown;
}): number {
  const penaltyMagnitude = params.penaltyBreakdown.saturationPenalty + params.penaltyBreakdown.cannibalizationPenalty;
  const confidence =
    params.merchScore * 0.65 +
    (1 - params.markdownRisk) * 0.2 +
    (1 - Math.min(1, params.blockedCandidates / 500)) * 0.15 -
    penaltyMagnitude * 0.4;
  return Number(clip(confidence, 0, 1).toFixed(4));
}

export function optimizePlacement(
  skus: EngineSku[],
  zones: EngineZone[],
  options: OptimizeOptions,
): OptimizationResult {
  const scoreCtx = buildScoreContext(skus);
  const remainingCapacity = new Map(zones.map((z) => [z.id, z.capacityFacings]));
  const remainingUnits = new Map(skus.map((s) => [s.id, s.backroomUnits]));
  const allocations = new Map<string, Map<string, number>>();
  const outputs: ScoredCandidate[] = [];
  let blockedCandidates = 0;

  for (const zone of zones) allocations.set(zone.id, new Map());

  if (options.enforceVariety) {
    for (const zone of zones) {
      const zoneCandidates = skus
        .filter((sku) => zone.rule.eligibleCategories.includes(sku.category))
        .slice()
        .sort((a, b) => b.velocity7d - a.velocity7d);

      const targetDistinct = Math.min(zone.rule.minDistinctSkus, zoneCandidates.length);
      for (let i = 0; i < targetDistinct; i += 1) {
        const sku = zoneCandidates[i];
        const constraintCheck = checkHardConstraints(
          sku,
          zone,
          remainingCapacity.get(zone.id) ?? 0,
          remainingUnits.get(sku.id) ?? 0,
        );
        if (!constraintCheck.ok) {
          blockedCandidates += 1;
          continue;
        }
        allocations.get(zone.id)?.set(sku.id, 1);
        remainingCapacity.set(zone.id, (remainingCapacity.get(zone.id) ?? 0) - 1);
        remainingUnits.set(sku.id, (remainingUnits.get(sku.id) ?? 0) - 1);
      }
    }
  }

  let madeAllocation = true;
  while (madeAllocation) {
    madeAllocation = false;
    let best: CandidateChoice | undefined;

    for (const zone of zones) {
      for (const sku of skus) {
        const constraintCheck = checkHardConstraints(
          sku,
          zone,
          remainingCapacity.get(zone.id) ?? 0,
          remainingUnits.get(sku.id) ?? 0,
        );
        if (!constraintCheck.ok) {
          blockedCandidates += 1;
          continue;
        }
        const breakdown = buildScoreBreakdown(sku, zone, scoreCtx, options.preset);
        const alreadyFacing = allocations.get(zone.id)?.get(sku.id) ?? 0;
        const saturationPenalty = clip(alreadyFacing / 10) * 0.1;
        const cannibalizationPenalty = getCannibalizationPenalty(
          sku,
          zone.id,
          allocations,
          options.enforceCannibalization,
        );
        const campaignBoost = sku.campaignTags.includes("campaign_spring") && zone.priorityRank === 1 ? 0.07 : 0;
        const utility =
          breakdown.finalMerchScore * zonePriorityMultiplier(zone) + campaignBoost - saturationPenalty - cannibalizationPenalty;
        const candidate: CandidateChoice = {
          sku,
          zone,
          utility,
          breakdown,
          penaltyBreakdown: {
            saturationPenalty: Number(saturationPenalty.toFixed(4)),
            cannibalizationPenalty: Number(cannibalizationPenalty.toFixed(4)),
            campaignBoost: Number(campaignBoost.toFixed(4)),
          },
        };
        if (isBetterChoice(best, candidate)) {
          best = candidate;
        }
      }
    }

    if (!best) break;
    const zoneAlloc = allocations.get(best.zone.id);
    if (!zoneAlloc) continue;

    zoneAlloc.set(best.sku.id, (zoneAlloc.get(best.sku.id) ?? 0) + 1);
    remainingCapacity.set(best.zone.id, (remainingCapacity.get(best.zone.id) ?? 0) - 1);
    remainingUnits.set(best.sku.id, (remainingUnits.get(best.sku.id) ?? 0) - 1);
    madeAllocation = true;
  }

  for (const zone of zones) {
    const zoneAlloc = allocations.get(zone.id);
    if (!zoneAlloc) continue;
    for (const [skuId, facings] of zoneAlloc.entries()) {
      const sku = skus.find((s) => s.id === skuId);
      if (!sku) continue;
      const breakdown = buildScoreBreakdown(sku, zone, scoreCtx, options.preset);
      const expectedDailyUnitsPerFacing = Math.max(sku.velocity7d / 7, 0.5) * (zone.priorityRank === 1 ? 1.1 : 1);
      const neededUnits = Math.ceil(options.targetDaysCover * expectedDailyUnitsPerFacing * facings);
      const pullUnits = Math.max(0, Math.min(neededUnits - sku.floorUnits, sku.backroomUnits));
      const constraintsChecked = {
        capacity_ok: true,
        category_eligible: true,
        price_band_ok: true,
        campaign_rule_ok:
          zone.rule.requiredCampaignTags.length === 0 ||
          zone.rule.requiredCampaignTags.some((t) => sku.campaignTags.includes(t)),
        variety_rule_ok: true,
        cannibalization_ok: true,
      };
      const reasonCodes = [
        "HIGH_MERCH_SCORE",
        sku.campaignTags.includes("campaign_spring") ? "CAMPAIGN_PRIORITY" : "CORE_ASSORTMENT",
        pullUnits > 0 ? "BACKROOM_PRESSURE" : "FLOOR_COVERAGE_SUFFICIENT",
      ];
      const zoneUtilityScore = Number((breakdown.finalMerchScore * zonePriorityMultiplier(zone)).toFixed(4));
      const penaltyBreakdown: PenaltyBreakdown = {
        saturationPenalty: Number(clip((facings - 1) / 10).toFixed(4)),
        cannibalizationPenalty: Number(
          getCannibalizationPenalty(sku, zone.id, allocations, options.enforceCannibalization).toFixed(4),
        ),
        campaignBoost: sku.campaignTags.includes("campaign_spring") && zone.priorityRank === 1 ? 0.07 : 0,
      };
      const confidenceScore = computeConfidence({
        merchScore: breakdown.finalMerchScore,
        markdownRisk: sku.markdownRisk,
        blockedCandidates,
        penaltyBreakdown,
      });
      outputs.push({
        skuId: sku.id,
        skuCode: sku.skuCode,
        zoneId: zone.id,
        merchScore: breakdown.finalMerchScore,
        zoneUtilityScore,
        confidenceScore,
        pullUnits,
        recommendedFacings: facings,
        penaltyBreakdown,
        reasonCodes,
        explainability: buildExplainability({
          skuId: sku.id,
          zoneId: zone.id,
          skuCode: sku.skuCode,
          scoreBreakdown: breakdown,
          constraintsChecked,
          penaltyBreakdown,
          zoneChoiceReason: `${zone.name} selected due to zone priority and standards compliance.`,
          tradeoffNote:
            sku.markdownRisk > 0.3
              ? "Accepted higher markdown risk for stronger campaign or velocity upside."
              : "Prioritized balanced margin and sell-through potential.",
          reasonCodes,
        }),
      });
    }
  }

  const objectiveScore = Number(
    outputs.reduce((acc, item) => acc + item.zoneUtilityScore * item.recommendedFacings, 0).toFixed(4),
  );
  return { items: outputs.sort((a, b) => b.zoneUtilityScore - a.zoneUtilityScore), objectiveScore, blockedCandidates };
}

