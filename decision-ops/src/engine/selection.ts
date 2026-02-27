import { RecommendationRow } from "../schemas/v1";
import { ScoredSku } from "./scoring";

export type SelectedPlanResult = {
  ranked: RecommendationRow[];
  selected: RecommendationRow[];
  total_labor: number;
  total_units: number;
};

export function selectFeasiblePlan(
  ranked: ScoredSku[],
  laborLimit: number | null,
  capacityLimit: number | null
): SelectedPlanResult {
  const rankedRows = ranked
    .map((item) => ({
      row: item,
      efficiency: item.required_labor_minutes > 0
        ? item.expected_margin_lift / item.required_labor_minutes
        : Number.POSITIVE_INFINITY,
    }))
    .sort((a, b) => {
      if (b.efficiency !== a.efficiency) return b.efficiency - a.efficiency;
      return b.row.priority_score - a.row.priority_score || a.row.sku.localeCompare(b.row.sku);
    });

  let laborUsed = 0;
  let unitsUsed = 0;
  const selected: RecommendationRow[] = [];

  for (const candidate of rankedRows) {
    const skuLabor = candidate.row.required_labor_minutes;
    const units = candidate.row.expected_units_to_move;
    const wouldExceedLabor = Number.isFinite(laborLimit ?? Infinity)
      ? laborUsed + skuLabor > (laborLimit ?? Infinity)
      : false;
    const wouldExceedUnits = Number.isFinite(capacityLimit ?? Infinity)
      ? unitsUsed + units > (capacityLimit ?? Infinity)
      : false;

    if (wouldExceedLabor || wouldExceedUnits) {
      continue;
    }

    if (
      (laborLimit !== null && laborLimit > 0 && laborUsed + skuLabor > laborLimit) ||
      (capacityLimit !== null && capacityLimit > 0 && unitsUsed + units > capacityLimit)
    ) {
      continue;
    }

    laborUsed += skuLabor;
    unitsUsed += units;
    selected.push({
      sku: candidate.row.sku,
      priority_score: candidate.row.priority_score,
      expected_margin_lift: candidate.row.expected_margin_lift,
      profit_impact_score: candidate.row.scores.profit_impact_score,
      demand_confidence_score: candidate.row.scores.demand_confidence_score,
      availability_risk_score: candidate.row.scores.availability_risk_score,
      labor_efficiency_score: candidate.row.scores.labor_efficiency_score,
      brand_fit_score: candidate.row.scores.brand_fit_score,
      inventory_risk_score: candidate.row.scores.inventory_risk_score,
      reasons: candidate.row.reasons,
      tradeoffs: candidate.row.tradeoffs,
      units_to_move: candidate.row.expected_units_to_move,
      required_labor_minutes: candidate.row.required_labor_minutes,
    });

    if (laborLimit === null && capacityLimit === null) {
      continue;
    }
    if (laborLimit !== null && laborUsed >= laborLimit) break;
    if (capacityLimit !== null && unitsUsed >= capacityLimit) break;
  }

  return {
    ranked: ranked.map((r) => ({
      sku: r.sku,
      priority_score: r.priority_score,
      expected_margin_lift: r.expected_margin_lift,
      profit_impact_score: r.scores.profit_impact_score,
      demand_confidence_score: r.scores.demand_confidence_score,
      availability_risk_score: r.scores.availability_risk_score,
      labor_efficiency_score: r.scores.labor_efficiency_score,
      brand_fit_score: r.scores.brand_fit_score,
      inventory_risk_score: r.scores.inventory_risk_score,
      reasons: r.reasons,
      tradeoffs: r.tradeoffs,
      units_to_move: r.expected_units_to_move,
      required_labor_minutes: r.required_labor_minutes,
    })),
    selected,
    total_labor: Number(laborUsed.toFixed(2)),
    total_units: Number(unitsUsed.toFixed(2)),
  };
}

export function constraintsRespected(
  selected: RecommendationRow[],
  laborLimit: number | null,
  capacityLimit: number | null
): boolean {
  if (selected.length === 0 && (laborLimit === null || laborLimit === 0) && (capacityLimit === null || capacityLimit === 0)) {
    return true;
  }

  const laborUsed = Number(selected.reduce((sum, row) => sum + row.required_labor_minutes, 0).toFixed(2));
  const unitUsed = Number(selected.reduce((sum, row) => sum + row.units_to_move, 0).toFixed(2));

  if (laborLimit !== null && laborUsed > laborLimit + 1e-9) return false;
  if (capacityLimit !== null && unitUsed > capacityLimit + 1e-9) return false;
  return true;
}
