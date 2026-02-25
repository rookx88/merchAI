import type { ScoredCandidate, WeightPresetName } from "@/types/domain";

export type ScenarioProjection = {
  scenario: WeightPresetName;
  projectedUnits: number;
  projectedRevenue: number;
  projectedGrossProfit: number;
  markdownRiskExposure: number;
};

type SimulatorSku = {
  skuCode: string;
  price: number;
  contributionMarginPerUnit: number;
  markdownRisk: number;
  unitCost: number;
  velocity7d: number;
};

export function simulateScenario(
  scenario: WeightPresetName,
  allocations: ScoredCandidate[],
  skuMap: Map<string, SimulatorSku>,
  horizonDays = 7,
): ScenarioProjection {
  let projectedUnits = 0;
  let projectedRevenue = 0;
  let projectedGrossProfit = 0;
  let markdownRiskExposure = 0;

  for (const alloc of allocations) {
    const sku = skuMap.get(alloc.skuCode);
    if (!sku) continue;
    const zoneLift = alloc.zoneId === "Z1" || alloc.zoneId === "Z2" || alloc.zoneId === "Z5" ? 1.15 : 1;
    const baseUnitsPerFacing = Math.max(sku.velocity7d / 7, 0.4);
    const units = alloc.recommendedFacings * zoneLift * baseUnitsPerFacing * alloc.merchScore * horizonDays;
    projectedUnits += units;
    projectedRevenue += units * sku.price;
    projectedGrossProfit += units * sku.contributionMarginPerUnit;
    markdownRiskExposure += alloc.pullUnits * sku.markdownRisk * sku.unitCost;
  }

  return {
    scenario,
    projectedUnits: Math.round(projectedUnits),
    projectedRevenue: Number(projectedRevenue.toFixed(2)),
    projectedGrossProfit: Number(projectedGrossProfit.toFixed(2)),
    markdownRiskExposure: Number(markdownRiskExposure.toFixed(2)),
  };
}

