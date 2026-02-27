import type { WeightPresetName } from "@/types/domain";

export type IngestRequest = {
  storeId: string;
  zones: Array<{
    id: string;
    name: string;
    capacityFacings: number;
    priorityRank: number;
    zoneType: string;
  }>;
  zoneRules: Array<{
    zoneId: string;
    eligibleCategories: string[];
    minPrice: number;
    maxPrice: number;
    requiredCampaignTags: string[];
    campaignPriorityWeight: number;
    minDistinctSkus: number;
    maxSameBrandAdjacent: number;
  }>;
  skus: Array<Record<string, unknown>>;
  inventoryPosition: Array<Record<string, unknown>>;
  salesMetrics: Array<Record<string, unknown>>;
};

export type ComputeRecommendationsRequest = {
  storeId: string;
  preset: WeightPresetName;
  penaltyPreset?: "balanced" | "variety_favoring" | "campaign_favoring";
  storeStatus?: "GREEN" | "YELLOW" | "RED";
  targetDaysCover: number;
  constraints?: {
    enforceVariety?: boolean;
    enforceCannibalization?: boolean;
  };
};

export type RunWorkflowStatus = "DRAFT" | "REVIEW" | "PUBLISHED";

export type ComputeRecommendationsResponse = {
  runId: string;
  status: RunWorkflowStatus;
  overallConfidence: number;
  objectiveScore: number;
  pullList: Array<{
    skuCode: string;
    pullUnits: number;
    priority: number;
    targetZones: string[];
    confidenceScore?: number;
  }>;
  placementPlan: Array<{
    zone: string;
    usedFacings: number;
    capacity: number;
    allocations: Array<{ skuCode: string; facings: number; confidenceScore?: number }>;
  }>;
  safety: { violations: number; blockedCandidates: number };
  staffing?: {
    staffingPlanId: string;
    storeStatus: "GREEN" | "YELLOW" | "RED";
    newTalentRatio: number;
    totalAssignedMinutes: number;
    totalPlannedMinutes: number;
    assignmentCount: number;
    exceptionCount: number;
  };
};

export type SimulateScenariosRequest = {
  storeId: string;
  runId?: string;
  scenarios: WeightPresetName[];
  horizonDays: number;
};

export type FeedbackExecutionRequest = {
  runId: string;
  entries: Array<{
    skuCode: string;
    zone: string;
    executed: boolean;
    notExecutedReason?: string;
    outcome2472h?: "sold_fast" | "steady" | "didnt_move";
    notes?: string;
  }>;
};

export type RoleName = "Associate" | "Manager" | "Admin";

export type ReplanRequest = {
  runId: string;
  storeId?: string;
  preset?: WeightPresetName;
  targetDaysCover?: number;
};

export type DecisionOpsConfig = {
  baseUrl: string;
  timeoutMs: number;
  modeMap: {
    Balanced: "balanced";
    "Profit Max": "margin";
    "Brand Max": "availability";
  };
};

