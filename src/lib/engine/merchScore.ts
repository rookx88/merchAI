import { PRESETS } from "@/lib/data/seedData";
import { clip, sigmoid } from "@/lib/engine/normalization";
import type { EngineSku, EngineZone, ScoreContext } from "@/lib/engine/types";
import type { ScoreBreakdown, WeightPresetName } from "@/types/domain";

function getCampaignFit(sku: EngineSku, zone: EngineZone): number {
  if (zone.rule.requiredCampaignTags.length === 0) {
    return sku.campaignTags.length > 0 ? 0.7 : 0.4;
  }
  const match = zone.rule.requiredCampaignTags.some((tag) => sku.campaignTags.includes(tag));
  return match ? 1 : 0.2;
}

function getPriceBandCompliance(sku: EngineSku, zone: EngineZone): number {
  return sku.price >= zone.rule.minPrice && sku.price <= zone.rule.maxPrice ? 1 : 0;
}

function getAdjacencyFit(sku: EngineSku, zone: EngineZone): number {
  if (zone.zoneType === "front") return sku.storyGroup.includes("spring") ? 0.95 : 0.75;
  if (zone.zoneType === "feature") return sku.campaignTags.includes("giftable") ? 0.9 : 0.65;
  return 0.7;
}

export function buildScoreBreakdown(
  sku: EngineSku,
  zone: EngineZone,
  ctx: ScoreContext,
  presetName: WeightPresetName,
): ScoreBreakdown {
  const campaignFit = getCampaignFit(sku, zone);
  const priceBandCompliance = getPriceBandCompliance(sku, zone);
  const adjacencyFit = getAdjacencyFit(sku, zone);

  const backroomFloorRatio = sku.backroomUnits / Math.max(sku.floorUnits, 1);
  const overstockWos = Math.max(sku.weeksOfSupply - 2, 0);
  const oversupplyPenalty = clip((sku.weeksOfSupply - 4) / 6);

  const stockDepthScore = clip(1 - Math.abs(2 - sku.weeksOfSupply) / 2);
  const seasonalityProxy = sku.campaignTags.includes("campaign_spring") ? 1 : 0.45;

  const sellThroughProbability = sigmoid(
    1.2 * ctx.normVelocity7d(sku.velocity7d) +
      0.8 * ctx.normTrendRatio(sku.trendRatio) +
      0.5 * seasonalityProxy +
      0.4 * stockDepthScore -
      0.6 * oversupplyPenalty,
  );

  const profitabilityScore = clip(
    0.45 * ctx.normGrossMargin(sku.grossMarginPct) +
      0.45 * ctx.normContribution(sku.contributionMarginPerUnit) -
      0.3 * ctx.normMarkdownRisk(sku.markdownRisk),
  );

  const brandAlignmentScore = clip(
    0.5 * campaignFit + 0.25 * adjacencyFit + 0.25 * priceBandCompliance,
  );

  const inventoryPressureScore = clip(
    0.55 * ctx.normBackroomFloorRatio(backroomFloorRatio) + 0.45 * ctx.normOverstockWos(overstockWos),
  );

  const preset = PRESETS[presetName];
  const finalMerchScore = clip(
    preset.wSellthrough * sellThroughProbability +
      preset.wProfit * profitabilityScore +
      preset.wBrand * brandAlignmentScore +
      preset.wInventoryPressure * inventoryPressureScore,
  );

  return {
    sellThroughProbability: Number(sellThroughProbability.toFixed(4)),
    profitabilityScore: Number(profitabilityScore.toFixed(4)),
    brandAlignmentScore: Number(brandAlignmentScore.toFixed(4)),
    inventoryPressureScore: Number(inventoryPressureScore.toFixed(4)),
    finalMerchScore: Number(finalMerchScore.toFixed(4)),
  };
}

