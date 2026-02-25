import type { EngineSku, EngineZone } from "@/lib/engine/types";

export type BlockedCandidate = {
  skuCode: string;
  zoneId: string;
  reasons: string[];
};

export function validateCandidateSafety(sku: EngineSku, zone: EngineZone): string[] {
  const violations: string[] = [];
  if (!zone.rule.eligibleCategories.includes(sku.category)) violations.push("CATEGORY_INELIGIBLE");
  if (sku.price < zone.rule.minPrice || sku.price > zone.rule.maxPrice) violations.push("PRICE_BAND_FAIL");
  if (
    zone.rule.requiredCampaignTags.length > 0 &&
    !zone.rule.requiredCampaignTags.some((tag) => sku.campaignTags.includes(tag))
  ) {
    violations.push("CAMPAIGN_RULE_FAIL");
  }
  return violations;
}

export function collectBlockedCandidates(skus: EngineSku[], zones: EngineZone[]): BlockedCandidate[] {
  const blocked: BlockedCandidate[] = [];
  for (const sku of skus) {
    for (const zone of zones) {
      const reasons = validateCandidateSafety(sku, zone);
      if (reasons.length > 0) {
        blocked.push({
          skuCode: sku.skuCode,
          zoneId: zone.id,
          reasons,
        });
      }
    }
  }
  return blocked;
}

