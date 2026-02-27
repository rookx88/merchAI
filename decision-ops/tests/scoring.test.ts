import assert from "node:assert/strict";
import test from "node:test";
import { buildRecommendations, rankRecommendations } from "../src/engine/scoring";
import { selectFeasiblePlan, constraintsRespected } from "../src/engine/selection";
import { Store, Mode } from "../src/schemas/v1";

const baseStore: Store = {
  store_id: "t1",
  skus: [
    {
      sku: "A123",
      margin_per_unit: 12,
      sell_through_rate: 0.7,
      recent_units_sold_7d: 40,
      inventory_backroom_units: 80,
      inventory_floor_units: 12,
      floor_exposure_ratio: 0.13,
      restock_labor_minutes: 20,
      inventory_days_on_hand: 12,
      category: "apparel",
    },
    {
      sku: "B321",
      margin_per_unit: 12,
      sell_through_rate: 0.7,
      recent_units_sold_7d: 40,
      inventory_backroom_units: 80,
      inventory_floor_units: 12,
      floor_exposure_ratio: 0.13,
      restock_labor_minutes: 20,
      inventory_days_on_hand: 12,
      category: "apparel",
    },
  ],
};

test("stable sorting should tie-break by SKU", () => {
  const ranked = rankRecommendations(buildRecommendations(baseStore, "balanced" as Mode));
  assert.equal(ranked[0].sku, "A123");
  assert.equal(ranked[1].sku, "B321");
});

test("constraint selection should respect labor/capacity", () => {
  const ranked = rankRecommendations(buildRecommendations(baseStore, "balanced" as Mode));
  const result = selectFeasiblePlan(ranked, 25, 100);
  const totalLabor = result.selected.reduce((sum, row) => sum + row.required_labor_minutes, 0);
  const totalUnits = result.selected.reduce((sum, row) => sum + row.units_to_move, 0);
  assert.ok(totalLabor <= 25 + 1e-9);
  assert.ok(totalUnits <= 100 + 1e-9);
  assert.ok(constraintsRespected(result.selected, 25, 100));
});

test("deterministic output for same input", () => {
  const first = rankRecommendations(buildRecommendations(baseStore, "margin" as Mode)).map((x) => ({
    sku: x.sku,
    score: x.priority_score,
    labor: x.required_labor_minutes,
    margin: x.expected_margin_lift,
  }));
  const second = rankRecommendations(buildRecommendations(baseStore, "margin" as Mode)).map((x) => ({
    sku: x.sku,
    score: x.priority_score,
    labor: x.required_labor_minutes,
    margin: x.expected_margin_lift,
  }));

  assert.deepEqual(first, second);
});
