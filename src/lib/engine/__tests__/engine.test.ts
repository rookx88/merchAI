import test from "node:test";
import assert from "node:assert/strict";
import { checkHardConstraints } from "@/lib/engine/constraints";
import { optimizePlacement } from "@/lib/engine/optimizer";
import { canTransitionRunStatus, summarizeFeedbackSignals } from "@/lib/engine/service";
import { enforceRole } from "@/lib/auth/rbac";
import {
  buildDecisionOpsStoreInput,
  callDecisionOpsPrioritize,
  mapDecisionOpsToCandidates,
  mapPresetToDecisionOpsMode,
} from "@/lib/engine/decisionOpsAdapter";
import type { EngineSku, EngineZone } from "@/lib/engine/types";
import decisionOpsFixture from "@/lib/engine/__tests__/fixtures/decisionOpsEnvelope.json";

const sku: EngineSku = {
  id: "sku1",
  skuCode: "SNK-001",
  name: "Protein Bar",
  brand: "TrailForge",
  category: "Snacks",
  subCategory: "Protein",
  price: 3.99,
  grossMarginPct: 60,
  contributionMarginPerUnit: 2.2,
  markdownRisk: 0.15,
  campaignTags: ["campaign_spring"],
  storyGroup: "protein",
  backroomUnits: 30,
  floorUnits: 6,
  velocity7d: 14,
  velocity28d: 50,
  trendRatio: 1.12,
  weeksOfSupply: 2.57,
};

const zone: EngineZone = {
  id: "Z1",
  name: "Endcap",
  capacityFacings: 10,
  priorityRank: 1,
  zoneType: "front",
  rule: {
    zoneId: "Z1",
    eligibleCategories: ["Snacks"],
    minPrice: 2.5,
    maxPrice: 8.5,
    requiredCampaignTags: ["campaign_spring"],
    campaignPriorityWeight: 1.2,
    minDistinctSkus: 1,
    maxSameBrandAdjacent: 2,
  },
};

test("hard constraints pass for eligible candidate", () => {
  const result = checkHardConstraints(sku, zone, 4, 10);
  assert.equal(result.ok, true);
});

test("hard constraints fail on invalid category", () => {
  const invalidZone = { ...zone, rule: { ...zone.rule, eligibleCategories: ["Beauty"] } };
  const result = checkHardConstraints(sku, invalidZone, 4, 10);
  assert.equal(result.ok, false);
  assert.ok(result.reasonCodes.includes("CATEGORY_INELIGIBLE"));
});

test("optimizer returns allocations without violating capacity", () => {
  const result = optimizePlacement([sku], [zone], {
    preset: "Balanced",
    targetDaysCover: 7,
    enforceVariety: true,
    enforceCannibalization: true,
  });
  const usedFacings = result.items.reduce((acc, cur) => acc + cur.recommendedFacings, 0);
  assert.ok(usedFacings <= zone.capacityFacings);
});

test("optimizer output is deterministic for tie conditions", () => {
  const skuTwin: EngineSku = {
    ...sku,
    id: "sku2",
    skuCode: "SNK-002",
  };
  const runA = optimizePlacement([sku, skuTwin], [zone], {
    preset: "Balanced",
    targetDaysCover: 7,
    enforceVariety: false,
    enforceCannibalization: true,
  });
  const runB = optimizePlacement([sku, skuTwin], [zone], {
    preset: "Balanced",
    targetDaysCover: 7,
    enforceVariety: false,
    enforceCannibalization: true,
  });
  assert.equal(runA.items[0]?.skuId, runB.items[0]?.skuId);
  assert.equal(runA.items[0]?.zoneId, runB.items[0]?.zoneId);
});

test("optimizer confidence stays in [0,1]", () => {
  const result = optimizePlacement([sku], [zone], {
    preset: "Balanced",
    targetDaysCover: 7,
    enforceVariety: true,
    enforceCannibalization: true,
  });
  for (const item of result.items) {
    assert.ok(item.confidenceScore >= 0);
    assert.ok(item.confidenceScore <= 1);
  }
});

test("workflow transition guards enforce DRAFT->REVIEW->PUBLISHED", () => {
  assert.equal(canTransitionRunStatus("DRAFT", "REVIEW"), true);
  assert.equal(canTransitionRunStatus("REVIEW", "PUBLISHED"), true);
  assert.equal(canTransitionRunStatus("DRAFT", "PUBLISHED"), false);
  assert.equal(canTransitionRunStatus("PUBLISHED", "REVIEW"), false);
});

test("replan feedback signal extraction counts zone full and missing items", () => {
  const signal = summarizeFeedbackSignals([
    { zoneId: "Z1", skuId: "A", notExecutedReason: "zone full" },
    { zoneId: "Z1", skuId: "B", notExecutedReason: "cannot find item" },
    { zoneId: "Z2", skuId: "C", notExecutedReason: null },
  ]);
  assert.equal(signal.noSpaceZones.has("Z1"), true);
  assert.equal(signal.missingSkuIds.has("B"), true);
  assert.equal(signal.noSpaceZones.size, 1);
  assert.equal(signal.missingSkuIds.size, 1);
});

test("rbac rejects manager-only route for associate", () => {
  const request = new Request("http://localhost/api/v1/alerts", {
    headers: { "x-user-role": "Associate" },
  });
  const result = enforceRole(request, "Manager");
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.status, 403);
  }
});

test("preset to decision-ops mode mapping is deterministic", () => {
  assert.equal(mapPresetToDecisionOpsMode("Balanced"), "balanced");
  assert.equal(mapPresetToDecisionOpsMode("Profit Max"), "margin");
  assert.equal(mapPresetToDecisionOpsMode("Brand Max"), "availability");
});

test("adapter builds decision-ops store input", () => {
  const payload = buildDecisionOpsStoreInput("STORE-001", [sku]);
  assert.equal(payload.store_id, "STORE-001");
  assert.equal(payload.skus.length, 1);
  assert.equal(payload.skus[0].sku, "SNK-001");
  assert.ok(payload.skus[0].sell_through_rate >= 0);
  assert.ok(payload.skus[0].sell_through_rate <= 1);
});

test("adapter maps decision-ops envelope to scored candidates", () => {
  const mapped = mapDecisionOpsToCandidates({
    data: decisionOpsFixture.data as Parameters<typeof mapDecisionOpsToCandidates>[0]["data"],
    skus: [
      sku,
      {
        ...sku,
        id: "sku2",
        skuCode: "SNK-002",
      },
    ],
    zones: [zone],
    targetDaysCover: 7,
  });
  assert.equal(mapped.items.length, 2);
  assert.ok(mapped.blockedCandidates >= 0);
  assert.ok(mapped.objectiveScore > 0);
  assert.ok(mapped.overallConfidence > 0);
});

test("decision-ops adapter surfaces endpoint errors", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () => {
    throw new Error("connect ECONNREFUSED");
  }) as typeof fetch;
  try {
    await assert.rejects(
      () =>
        callDecisionOpsPrioritize({
          store: buildDecisionOpsStoreInput("STORE-001", [sku]),
          mode: "balanced",
          laborLimit: 200,
          capacityLimit: 200,
          timeoutMs: 50,
        }),
      /Unable to reach decision-ops/,
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

