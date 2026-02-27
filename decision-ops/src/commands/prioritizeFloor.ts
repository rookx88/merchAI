import { Mode, PrioritizeOutputSchema, Store } from "../schemas/v1";
import { loadStoreJson, printJson, printJsonError } from "../utils/retailLoader";
import { buildRecommendations, rankRecommendations } from "../engine/scoring";
import { selectFeasiblePlan, constraintsRespected } from "../engine/selection";
import { PrioritizeOutput } from "../schemas/v1";

const DEFAULT_WEIGHTS: Record<Mode, PrioritizeOutput["objectives"]> = {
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

export async function runPrioritizeFloor(options: {
  input: string;
  labor?: number;
  capacity?: number;
  mode: Mode;
  limit?: number;
  pretty: boolean;
}): Promise<void> {
  let store: Store;
  try {
    store = await loadStoreJson(options.input);
  } catch (err) {
    printJsonError("Invalid input schema", [(err as Error).message], { input: options.input }, options.pretty);
    return;
  }

  const scored = buildRecommendations(store, options.mode);
  const ranked = rankRecommendations(scored);
  const selected = selectFeasiblePlan(
    ranked,
    Number.isFinite(options.labor ?? NaN) ? (options.labor as number) : null,
    Number.isFinite(options.capacity ?? NaN) ? (options.capacity as number) : null
  );

  const rankedRows = ranked.slice(0, options.limit ?? ranked.length).map((x) => ({
    sku: x.sku,
    priority_score: x.priority_score,
    expected_margin_lift: x.expected_margin_lift,
    profit_impact_score: x.scores.profit_impact_score,
    demand_confidence_score: x.scores.demand_confidence_score,
    availability_risk_score: x.scores.availability_risk_score,
    labor_efficiency_score: x.scores.labor_efficiency_score,
    brand_fit_score: x.scores.brand_fit_score,
    inventory_risk_score: x.scores.inventory_risk_score,
    reasons: x.reasons,
    tradeoffs: x.tradeoffs,
    units_to_move: x.expected_units_to_move,
    required_labor_minutes: x.required_labor_minutes,
  }));

  const selectedRows = selected.selected.slice(0, options.limit ?? selected.selected.length);

  const response: PrioritizeOutput = {
    mode: options.mode,
    objectives: DEFAULT_WEIGHTS[options.mode],
    summary: {
      total_expected_margin_lift: Number(selectedRows.reduce((sum, row) => sum + row.expected_margin_lift, 0).toFixed(2)),
      total_labor_minutes_used: selectedRows.reduce((sum, row) => sum + row.required_labor_minutes, 0),
      total_units_to_move: selectedRows.reduce((sum, row) => sum + row.units_to_move, 0),
      constraints_respected: constraintsRespected(selectedRows, options.labor ?? null, options.capacity ?? null),
      labor_limit: options.labor ?? null,
      capacity_limit: options.capacity ?? null,
      ranked_count: rankedRows.length,
      selected_count: selectedRows.length,
    },
    ranked_recommendations: rankedRows,
    selected_plan: selectedRows,
  };

  const parsed = PrioritizeOutputSchema.safeParse(response);
  if (!parsed.success) {
    printJsonError("Internal validation failure for response", parsed.error.issues.map((issue) => issue.message), response, options.pretty);
    return;
  }

  printJson(parsed.data, options.pretty);
}

