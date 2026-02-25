export type EngineSku = {
  id: string;
  skuCode: string;
  name: string;
  brand: string;
  category: string;
  subCategory: string;
  price: number;
  grossMarginPct: number;
  contributionMarginPerUnit: number;
  markdownRisk: number;
  campaignTags: string[];
  storyGroup: string;
  backroomUnits: number;
  floorUnits: number;
  velocity7d: number;
  velocity28d: number;
  trendRatio: number;
  weeksOfSupply: number;
};

export type EngineZoneRule = {
  zoneId: string;
  eligibleCategories: string[];
  minPrice: number;
  maxPrice: number;
  requiredCampaignTags: string[];
  campaignPriorityWeight: number;
  minDistinctSkus: number;
  maxSameBrandAdjacent: number;
};

export type EngineZone = {
  id: string;
  name: string;
  capacityFacings: number;
  priorityRank: number;
  zoneType: string;
  rule: EngineZoneRule;
};

export type ScoreContext = {
  normVelocity7d: (value: number) => number;
  normTrendRatio: (value: number) => number;
  normGrossMargin: (value: number) => number;
  normContribution: (value: number) => number;
  normMarkdownRisk: (value: number) => number;
  normBackroomFloorRatio: (value: number) => number;
  normOverstockWos: (value: number) => number;
};

