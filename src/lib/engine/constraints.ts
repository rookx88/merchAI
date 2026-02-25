import type { EngineSku, EngineZone } from "@/lib/engine/types";

export type ConstraintCheck = {
  ok: boolean;
  checks: {
    capacityOk: boolean;
    categoryEligible: boolean;
    priceBandOk: boolean;
    campaignRuleOk: boolean;
    inventoryOk: boolean;
  };
  reasonCodes: string[];
};

export function checkHardConstraints(
  sku: EngineSku,
  zone: EngineZone,
  remainingCapacity: number,
  remainingSkuUnits: number,
): ConstraintCheck {
  const categoryEligible = zone.rule.eligibleCategories.includes(sku.category);
  const priceBandOk = sku.price >= zone.rule.minPrice && sku.price <= zone.rule.maxPrice;
  const capacityOk = remainingCapacity > 0;
  const campaignRuleOk =
    zone.rule.requiredCampaignTags.length === 0 ||
    zone.rule.requiredCampaignTags.some((tag) => sku.campaignTags.includes(tag));
  const inventoryOk = remainingSkuUnits > 0;

  const reasonCodes: string[] = [];
  if (!categoryEligible) reasonCodes.push("CATEGORY_INELIGIBLE");
  if (!priceBandOk) reasonCodes.push("PRICE_BAND_FAIL");
  if (!capacityOk) reasonCodes.push("ZONE_FULL");
  if (!campaignRuleOk) reasonCodes.push("CAMPAIGN_RULE_FAIL");
  if (!inventoryOk) reasonCodes.push("NO_BACKROOM_STOCK");

  return {
    ok: categoryEligible && priceBandOk && capacityOk && campaignRuleOk && inventoryOk,
    checks: { capacityOk, categoryEligible, priceBandOk, campaignRuleOk, inventoryOk },
    reasonCodes,
  };
}

