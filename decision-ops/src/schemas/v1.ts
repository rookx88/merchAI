import { z } from "zod";

export const EnvelopeSchema = z.object({
  schema_version: z.literal("v1"),
  generated_at: z.string().datetime(),
  data: z.record(z.unknown()),
});

export const StoreSkuSchema = z.object({
  sku: z.string().min(1),
  margin_per_unit: z.number().nonnegative(),
  sell_through_rate: z.number().min(0).max(1),
  recent_units_sold_7d: z.number().nonnegative(),
  inventory_backroom_units: z.number().nonnegative(),
  inventory_floor_units: z.number().nonnegative(),
  floor_exposure_ratio: z.number().min(0).max(1),
  restock_labor_minutes: z.number().positive(),
  inventory_days_on_hand: z.number().nonnegative(),
  category: z.string().min(1),
});

export const StoreSchema = z.object({
  store_id: z.string().min(1),
  skus: z.array(StoreSkuSchema).nonempty(),
});

export const RetailIntelOutputSKU = z.object({
  sku: z.string().min(1),
  priority_score: z.number().min(0).max(100),
  expected_margin_lift: z.number(),
  profit_impact_score: z.number().min(0).max(100),
  demand_confidence_score: z.number().min(0).max(100),
  availability_risk_score: z.number().min(0).max(100),
  labor_efficiency_score: z.number().min(0).max(100),
  brand_fit_score: z.number().min(0).max(100),
  inventory_risk_score: z.number().min(0).max(100),
  reasons: z.array(z.string()).length(2),
  tradeoffs: z.array(z.string()).length(1),
  units_to_move: z.number().nonnegative(),
  required_labor_minutes: z.number().nonnegative(),
});

export const ModeSchema = z.enum(["balanced", "margin", "availability", "labor"]);

export const ObjectivesSchema = z.object({
  profit: z.number().min(0).max(1),
  demand: z.number().min(0).max(1),
  availability: z.number().min(0).max(1),
  labor: z.number().min(0).max(1),
  brand: z.number().min(0).max(1),
  inventory: z.number().min(0).max(1),
});

export const PrioritizeOutputSchema = z.object({
  mode: ModeSchema,
  objectives: ObjectivesSchema,
  summary: z.object({
    total_expected_margin_lift: z.number(),
    total_labor_minutes_used: z.number().nonnegative(),
    total_units_to_move: z.number().nonnegative(),
    constraints_respected: z.boolean(),
    labor_limit: z.number().nullable(),
    capacity_limit: z.number().nullable(),
    ranked_count: z.number().nonnegative(),
    selected_count: z.number().nonnegative(),
  }),
  ranked_recommendations: z.array(RetailIntelOutputSKU),
  selected_plan: z.array(RetailIntelOutputSKU),
});

export const ValidateOutputSchema = z.object({
  valid: z.boolean(),
  errors: z.array(z.string()),
  counts: z.object({
    sku_count: z.number(),
    category_count: z.number(),
    top_categories: z.array(z.object({ category: z.string(), count: z.number() })),
  }),
});

export const ScenarioEnum = z.enum(["small-store", "big-box", "seasonal"]);

export type StoreSku = z.infer<typeof StoreSkuSchema>;
export type Store = z.infer<typeof StoreSchema>;
export type PrioritizeOutput = z.infer<typeof PrioritizeOutputSchema>;
export type RecommendationRow = z.infer<typeof RetailIntelOutputSKU>;
export type ValidateOutput = z.infer<typeof ValidateOutputSchema>;
export type Mode = z.infer<typeof ModeSchema>;
export type Scenario = z.infer<typeof ScenarioEnum>;
