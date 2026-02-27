import type { WeightPresetName } from "@/types/domain";

export const ZONES = [
  { id: "Z1", name: "Endcap", capacityFacings: 24, priorityRank: 1, zoneType: "front" },
  { id: "Z2", name: "Front Table", capacityFacings: 18, priorityRank: 1, zoneType: "front" },
  { id: "Z3", name: "Aisle Bay A", capacityFacings: 30, priorityRank: 2, zoneType: "aisle" },
  { id: "Z4", name: "Aisle Bay B", capacityFacings: 30, priorityRank: 2, zoneType: "aisle" },
  { id: "Z5", name: "Feature Wall", capacityFacings: 16, priorityRank: 1, zoneType: "feature" },
] as const;

export const ZONE_RULES = [
  {
    zoneId: "Z1",
    eligibleCategories: ["Beverage", "Snacks", "Seasonal Gifts"],
    minPrice: 2.99,
    maxPrice: 29.99,
    requiredCampaignTags: ["campaign_spring"],
    campaignPriorityWeight: 1.2,
    minDistinctSkus: 6,
    maxSameBrandAdjacent: 2,
  },
  {
    zoneId: "Z2",
    eligibleCategories: ["Beauty", "Home Fragrance", "Seasonal Gifts", "Stationery"],
    minPrice: 4.99,
    maxPrice: 39.99,
    requiredCampaignTags: ["giftable", "new_arrival", "campaign_spring"],
    campaignPriorityWeight: 1.15,
    minDistinctSkus: 5,
    maxSameBrandAdjacent: 2,
  },
  {
    zoneId: "Z3",
    eligibleCategories: ["Beverage", "Snacks", "Stationery"],
    minPrice: 2.49,
    maxPrice: 24.99,
    requiredCampaignTags: [],
    campaignPriorityWeight: 1.0,
    minDistinctSkus: 8,
    maxSameBrandAdjacent: 3,
  },
  {
    zoneId: "Z4",
    eligibleCategories: ["Beauty", "Home Fragrance", "Stationery", "Seasonal Gifts"],
    minPrice: 2.49,
    maxPrice: 39.99,
    requiredCampaignTags: [],
    campaignPriorityWeight: 1.0,
    minDistinctSkus: 8,
    maxSameBrandAdjacent: 3,
  },
  {
    zoneId: "Z5",
    eligibleCategories: ["Beauty", "Home Fragrance", "Seasonal Gifts"],
    minPrice: 6.99,
    maxPrice: 49.99,
    requiredCampaignTags: ["giftable", "campaign_spring"],
    campaignPriorityWeight: 1.3,
    minDistinctSkus: 5,
    maxSameBrandAdjacent: 2,
  },
] as const;

type SeedSku = {
  skuCode: string;
  name: string;
  brand: string;
  category: string;
  subCategory: string;
  price: number;
  unitCost: number;
  markdownRisk: number;
  velocity7d: number;
  velocity28d: number;
  backroomUnits: number;
  floorUnits: number;
  campaignTags: string[];
  storyGroup: string;
};

export const SKU_SEED: SeedSku[] = [
  { skuCode: "BEV-001", name: "Sparkling Citrus 330ml", brand: "NorthPeak", category: "Beverage", subCategory: "Sparkling", price: 3.49, unitCost: 1.42, markdownRisk: 0.15, velocity7d: 34, velocity28d: 120, backroomUnits: 72, floorUnits: 18, campaignTags: ["new_arrival", "campaign_spring"], storyGroup: "citrus_refresh" },
  { skuCode: "BEV-002", name: "Sparkling Berry 330ml", brand: "NorthPeak", category: "Beverage", subCategory: "Sparkling", price: 3.49, unitCost: 1.46, markdownRisk: 0.19, velocity7d: 28, velocity28d: 104, backroomUnits: 64, floorUnits: 14, campaignTags: ["campaign_spring"], storyGroup: "berry_refresh" },
  { skuCode: "BEV-003", name: "Cold Brew Mocha 250ml", brand: "UrbanCup", category: "Beverage", subCategory: "Coffee", price: 4.99, unitCost: 2.35, markdownRisk: 0.22, velocity7d: 22, velocity28d: 88, backroomUnits: 50, floorUnits: 12, campaignTags: ["impulse"], storyGroup: "coffee_pickmeup" },
  { skuCode: "BEV-004", name: "Matcha Latte 250ml", brand: "UrbanCup", category: "Beverage", subCategory: "Coffee", price: 5.49, unitCost: 2.56, markdownRisk: 0.27, velocity7d: 18, velocity28d: 64, backroomUnits: 58, floorUnits: 8, campaignTags: ["new_arrival", "premium"], storyGroup: "coffee_pickmeup" },
  { skuCode: "BEV-005", name: "Electrolyte Water 500ml", brand: "Hydra+", category: "Beverage", subCategory: "Hydration", price: 2.99, unitCost: 1.11, markdownRisk: 0.1, velocity7d: 40, velocity28d: 150, backroomUnits: 80, floorUnits: 20, campaignTags: ["value_core"], storyGroup: "hydration_core" },
  { skuCode: "BEV-006", name: "Ginger Shot 60ml", brand: "Hydra+", category: "Beverage", subCategory: "Wellness", price: 3.99, unitCost: 1.7, markdownRisk: 0.25, velocity7d: 16, velocity28d: 60, backroomUnits: 44, floorUnits: 6, campaignTags: ["wellness", "campaign_spring"], storyGroup: "wellness_boost" },
  { skuCode: "SNK-001", name: "Protein Bar Peanut", brand: "TrailForge", category: "Snacks", subCategory: "Protein", price: 2.79, unitCost: 1.08, markdownRisk: 0.12, velocity7d: 48, velocity28d: 180, backroomUnits: 90, floorUnits: 24, campaignTags: ["value_core"], storyGroup: "protein_on_go" },
  { skuCode: "SNK-002", name: "Protein Bar Choco", brand: "TrailForge", category: "Snacks", subCategory: "Protein", price: 2.79, unitCost: 1.1, markdownRisk: 0.14, velocity7d: 45, velocity28d: 170, backroomUnits: 84, floorUnits: 22, campaignTags: ["value_core"], storyGroup: "protein_on_go" },
  { skuCode: "SNK-003", name: "Nut Mix Sea Salt 150g", brand: "GoodHarvest", category: "Snacks", subCategory: "Nuts", price: 5.99, unitCost: 2.52, markdownRisk: 0.18, velocity7d: 20, velocity28d: 82, backroomUnits: 70, floorUnits: 10, campaignTags: ["premium"], storyGroup: "snack_share" },
  { skuCode: "SNK-004", name: "Kettle Chips Truffle", brand: "GoodHarvest", category: "Snacks", subCategory: "Chips", price: 4.99, unitCost: 2.05, markdownRisk: 0.21, velocity7d: 24, velocity28d: 90, backroomUnits: 66, floorUnits: 12, campaignTags: ["campaign_spring"], storyGroup: "snack_share" },
  { skuCode: "SNK-005", name: "Fruit Chews Variety", brand: "SunBite", category: "Snacks", subCategory: "Candy", price: 3.49, unitCost: 1.2, markdownRisk: 0.16, velocity7d: 30, velocity28d: 114, backroomUnits: 60, floorUnits: 15, campaignTags: ["family"], storyGroup: "sweet_treat" },
  { skuCode: "SNK-006", name: "Rice Crisps Chili", brand: "SunBite", category: "Snacks", subCategory: "Crisps", price: 3.29, unitCost: 1.15, markdownRisk: 0.2, velocity7d: 19, velocity28d: 70, backroomUnits: 52, floorUnits: 9, campaignTags: ["new_arrival"], storyGroup: "savory_light" },
  { skuCode: "BEA-001", name: "Lip Balm Mint", brand: "GlowLab", category: "Beauty", subCategory: "Lip Care", price: 4.99, unitCost: 1.65, markdownRisk: 0.11, velocity7d: 26, velocity28d: 96, backroomUnits: 40, floorUnits: 10, campaignTags: ["impulse", "giftable"], storyGroup: "selfcare_quick" },
  { skuCode: "BEA-002", name: "Hand Cream Shea", brand: "GlowLab", category: "Beauty", subCategory: "Hand Care", price: 8.99, unitCost: 3.6, markdownRisk: 0.14, velocity7d: 21, velocity28d: 80, backroomUnits: 38, floorUnits: 9, campaignTags: ["giftable", "campaign_spring"], storyGroup: "selfcare_quick" },
  { skuCode: "BEA-003", name: "Face Mist Rose", brand: "Mira", category: "Beauty", subCategory: "Skin Care", price: 11.99, unitCost: 4.95, markdownRisk: 0.2, velocity7d: 14, velocity28d: 52, backroomUnits: 32, floorUnits: 7, campaignTags: ["premium", "new_arrival"], storyGroup: "refresh_ritual" },
  { skuCode: "BEA-004", name: "Sheet Mask Aloe (3pk)", brand: "Mira", category: "Beauty", subCategory: "Skin Care", price: 9.99, unitCost: 3.9, markdownRisk: 0.17, velocity7d: 18, velocity28d: 68, backroomUnits: 36, floorUnits: 8, campaignTags: ["giftable"], storyGroup: "refresh_ritual" },
  { skuCode: "BEA-005", name: "Mini Fragrance Roll-on", brand: "Nova Scent", category: "Beauty", subCategory: "Fragrance", price: 14.99, unitCost: 5.8, markdownRisk: 0.23, velocity7d: 12, velocity28d: 44, backroomUnits: 28, floorUnits: 6, campaignTags: ["giftable", "premium"], storyGroup: "scent_story" },
  { skuCode: "BEA-006", name: "Nail Color Coral", brand: "Nova Scent", category: "Beauty", subCategory: "Nails", price: 7.99, unitCost: 2.9, markdownRisk: 0.26, velocity7d: 11, velocity28d: 40, backroomUnits: 30, floorUnits: 5, campaignTags: ["campaign_spring"], storyGroup: "color_pop" },
  { skuCode: "HFR-001", name: "Soy Candle Linen 200g", brand: "HomeMuse", category: "Home Fragrance", subCategory: "Candle", price: 15.99, unitCost: 6.1, markdownRisk: 0.24, velocity7d: 10, velocity28d: 36, backroomUnits: 26, floorUnits: 5, campaignTags: ["giftable", "premium"], storyGroup: "cozy_home" },
  { skuCode: "HFR-002", name: "Soy Candle Citrus 200g", brand: "HomeMuse", category: "Home Fragrance", subCategory: "Candle", price: 15.99, unitCost: 6.05, markdownRisk: 0.22, velocity7d: 12, velocity28d: 42, backroomUnits: 28, floorUnits: 6, campaignTags: ["campaign_spring", "giftable"], storyGroup: "cozy_home" },
  { skuCode: "HFR-003", name: "Reed Diffuser Cedar", brand: "ScentNest", category: "Home Fragrance", subCategory: "Diffuser", price: 19.99, unitCost: 8.4, markdownRisk: 0.27, velocity7d: 8, velocity28d: 30, backroomUnits: 22, floorUnits: 4, campaignTags: ["premium"], storyGroup: "cozy_home" },
  { skuCode: "HFR-004", name: "Room Spray Fresh Cotton", brand: "ScentNest", category: "Home Fragrance", subCategory: "Spray", price: 12.99, unitCost: 4.8, markdownRisk: 0.19, velocity7d: 13, velocity28d: 48, backroomUnits: 24, floorUnits: 6, campaignTags: ["new_arrival"], storyGroup: "air_refresh" },
  { skuCode: "HFR-005", name: "Wax Melt Vanilla (6pc)", brand: "Aura", category: "Home Fragrance", subCategory: "Wax Melt", price: 6.99, unitCost: 2.2, markdownRisk: 0.21, velocity7d: 17, velocity28d: 60, backroomUnits: 34, floorUnits: 8, campaignTags: ["value_core"], storyGroup: "cozy_home" },
  { skuCode: "HFR-006", name: "Car Diffuser Ocean", brand: "Aura", category: "Home Fragrance", subCategory: "Car", price: 9.99, unitCost: 3.85, markdownRisk: 0.25, velocity7d: 9, velocity28d: 34, backroomUnits: 20, floorUnits: 4, campaignTags: ["impulse"], storyGroup: "air_refresh" },
  { skuCode: "STN-001", name: "A5 Notebook Dotted", brand: "PaperTrail", category: "Stationery", subCategory: "Notebook", price: 6.99, unitCost: 2.45, markdownRisk: 0.1, velocity7d: 23, velocity28d: 88, backroomUnits: 44, floorUnits: 11, campaignTags: ["value_core"], storyGroup: "desk_reset" },
  { skuCode: "STN-002", name: "Gel Pen Set (5)", brand: "PaperTrail", category: "Stationery", subCategory: "Pens", price: 5.99, unitCost: 2.1, markdownRisk: 0.12, velocity7d: 25, velocity28d: 92, backroomUnits: 48, floorUnits: 12, campaignTags: ["impulse"], storyGroup: "desk_reset" },
  { skuCode: "STN-003", name: "Planner Weekly", brand: "Planly", category: "Stationery", subCategory: "Planner", price: 12.99, unitCost: 4.9, markdownRisk: 0.18, velocity7d: 15, velocity28d: 58, backroomUnits: 30, floorUnits: 7, campaignTags: ["new_arrival"], storyGroup: "productivity" },
  { skuCode: "STN-004", name: "Sticky Notes Pastel", brand: "Planly", category: "Stationery", subCategory: "Paper", price: 4.49, unitCost: 1.5, markdownRisk: 0.09, velocity7d: 28, velocity28d: 108, backroomUnits: 56, floorUnits: 14, campaignTags: ["value_core"], storyGroup: "desk_reset" },
  { skuCode: "STN-005", name: "Desk Organizer Mini", brand: "Mono", category: "Stationery", subCategory: "Desk", price: 14.99, unitCost: 6.2, markdownRisk: 0.21, velocity7d: 9, velocity28d: 34, backroomUnits: 24, floorUnits: 5, campaignTags: ["premium"], storyGroup: "productivity" },
  { skuCode: "STN-006", name: "Marker Set Neon", brand: "Mono", category: "Stationery", subCategory: "Markers", price: 8.99, unitCost: 3.2, markdownRisk: 0.16, velocity7d: 16, velocity28d: 62, backroomUnits: 32, floorUnits: 8, campaignTags: ["campaign_spring"], storyGroup: "color_pop" },
  { skuCode: "SEA-001", name: "Gift Box Small", brand: "WrapCo", category: "Seasonal Gifts", subCategory: "Wrap", price: 3.99, unitCost: 1.3, markdownRisk: 0.3, velocity7d: 22, velocity28d: 76, backroomUnits: 80, floorUnits: 10, campaignTags: ["campaign_spring", "giftable"], storyGroup: "spring_gifting" },
  { skuCode: "SEA-002", name: "Gift Box Medium", brand: "WrapCo", category: "Seasonal Gifts", subCategory: "Wrap", price: 5.99, unitCost: 2, markdownRisk: 0.32, velocity7d: 18, velocity28d: 64, backroomUnits: 72, floorUnits: 8, campaignTags: ["campaign_spring", "giftable"], storyGroup: "spring_gifting" },
  { skuCode: "SEA-003", name: "Tissue Paper Floral (10)", brand: "WrapCo", category: "Seasonal Gifts", subCategory: "Wrap", price: 2.99, unitCost: 0.9, markdownRisk: 0.35, velocity7d: 24, velocity28d: 84, backroomUnits: 90, floorUnits: 12, campaignTags: ["campaign_spring"], storyGroup: "spring_gifting" },
  { skuCode: "SEA-004", name: "Greeting Card Set (6)", brand: "NoteJoy", category: "Seasonal Gifts", subCategory: "Cards", price: 7.99, unitCost: 2.7, markdownRisk: 0.28, velocity7d: 14, velocity28d: 50, backroomUnits: 46, floorUnits: 6, campaignTags: ["giftable"], storyGroup: "celebration" },
  { skuCode: "SEA-005", name: "Mini Plush Bunny", brand: "NoteJoy", category: "Seasonal Gifts", subCategory: "Novelty", price: 9.99, unitCost: 3.9, markdownRisk: 0.4, velocity7d: 12, velocity28d: 42, backroomUnits: 52, floorUnits: 5, campaignTags: ["campaign_spring", "impulse"], storyGroup: "spring_gifting" },
  { skuCode: "SEA-006", name: "Ribbon Pack Pastel", brand: "NoteJoy", category: "Seasonal Gifts", subCategory: "Wrap", price: 4.99, unitCost: 1.6, markdownRisk: 0.33, velocity7d: 19, velocity28d: 70, backroomUnits: 64, floorUnits: 9, campaignTags: ["campaign_spring"], storyGroup: "spring_gifting" },
];

export const PRESETS: Record<
  WeightPresetName,
  { wSellthrough: number; wProfit: number; wBrand: number; wInventoryPressure: number }
> = {
  Balanced: { wSellthrough: 0.4, wProfit: 0.3, wBrand: 0.2, wInventoryPressure: 0.1 },
  "Profit Max": { wSellthrough: 0.25, wProfit: 0.5, wBrand: 0.15, wInventoryPressure: 0.1 },
  "Brand Max": { wSellthrough: 0.25, wProfit: 0.2, wBrand: 0.45, wInventoryPressure: 0.1 },
};

export const LABOR_STANDARDS = [
  { taskType: "ENDCAP_STOCK_AND_SCAN", baseMinutes: 10, minSkillLevel: "L1", workcenter: "STOCKING" },
  { taskType: "FRONT_TABLE_RECOVERY_AND_SCAN", baseMinutes: 8, minSkillLevel: "L1", workcenter: "SALESFLOOR" },
  { taskType: "FEATURE_WALL_BRAND_SCAN", baseMinutes: 7, minSkillLevel: "L2", workcenter: "SALESFLOOR" },
  { taskType: "AISLE_REPLENISHMENT", baseMinutes: 6, minSkillLevel: "L1", workcenter: "STOCKING" },
  { taskType: "PULL_AND_STAGE", baseMinutes: 6, minSkillLevel: "L1", workcenter: "TRAILER" },
  { taskType: "TRAILER_CASE_PROCESS", baseMinutes: 2, minSkillLevel: "L1", workcenter: "TRAILER" },
  { taskType: "COMPLIANCE_AUDIT", baseMinutes: 12, minSkillLevel: "L2", workcenter: "SALESFLOOR" },
  { taskType: "FLOOR_SET_COMPLEX", baseMinutes: 15, minSkillLevel: "L3", workcenter: "SALESFLOOR" },
] as const;

