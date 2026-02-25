export type WeightPresetName = "Balanced" | "Profit Max" | "Brand Max";

export type DriverDetail = {
  driver: string;
  impact: number;
  detail: string;
};

export type PenaltyBreakdown = {
  saturationPenalty: number;
  cannibalizationPenalty: number;
  campaignBoost: number;
};

export type Explainability = {
  skuId: string;
  zoneId: string;
  topDrivers: DriverDetail[];
  penaltyBreakdown?: PenaltyBreakdown;
  constraintsChecked: Record<string, boolean>;
  zoneChoiceReason: string;
  tradeoffNote: string;
  reasonCodes: string[];
};

export type ScoreBreakdown = {
  sellThroughProbability: number;
  profitabilityScore: number;
  brandAlignmentScore: number;
  inventoryPressureScore: number;
  finalMerchScore: number;
};

export type ScoredCandidate = {
  skuId: string;
  skuCode: string;
  zoneId: string;
  merchScore: number;
  zoneUtilityScore: number;
  confidenceScore: number;
  pullUnits: number;
  recommendedFacings: number;
  penaltyBreakdown?: PenaltyBreakdown;
  reasonCodes: string[];
  explainability: Explainability;
};

