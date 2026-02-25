import type { Explainability, PenaltyBreakdown, ScoreBreakdown } from "@/types/domain";

type ConstraintsChecked = Record<string, boolean>;

export function buildExplainability(params: {
  skuId: string;
  zoneId: string;
  skuCode: string;
  scoreBreakdown: ScoreBreakdown;
  constraintsChecked: ConstraintsChecked;
  penaltyBreakdown?: PenaltyBreakdown;
  zoneChoiceReason: string;
  tradeoffNote: string;
  reasonCodes: string[];
}): Explainability {
  const entries = [
    {
      driver: "sell_through_probability",
      impact: params.scoreBreakdown.sellThroughProbability,
      detail: `Strong velocity/trend profile for ${params.skuCode}.`,
    },
    {
      driver: "profitability_score",
      impact: params.scoreBreakdown.profitabilityScore,
      detail: "Contribution margin and margin percent support this placement.",
    },
    {
      driver: "brand_alignment_score",
      impact: params.scoreBreakdown.brandAlignmentScore,
      detail: "Campaign and zone standards fit this SKU.",
    },
    {
      driver: "inventory_pressure_score",
      impact: params.scoreBreakdown.inventoryPressureScore,
      detail: "Backroom pressure suggests bringing more units to floor.",
    },
  ]
    .sort((a, b) => b.impact - a.impact)
    .slice(0, 3)
    .map((d) => ({ ...d, impact: Number(d.impact.toFixed(3)) }));

  return {
    skuId: params.skuId,
    zoneId: params.zoneId,
    topDrivers: entries,
    penaltyBreakdown: params.penaltyBreakdown,
    constraintsChecked: params.constraintsChecked,
    zoneChoiceReason: params.zoneChoiceReason,
    tradeoffNote: params.tradeoffNote,
    reasonCodes: params.reasonCodes,
  };
}

