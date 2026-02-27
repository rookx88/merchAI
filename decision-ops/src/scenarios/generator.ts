import { writeFile } from "node:fs/promises";
import path from "node:path";
import { Store } from "../schemas/v1";
import { clamp } from "../engine/normalize";

type ScenarioSpec = {
  minSkus: number;
  maxSkus: number;
  marginRange: [number, number];
  laborRange: [number, number];
  sellThroughRange: [number, number];
  daysRange: [number, number];
  backroomRange: [number, number];
  floorRange: [number, number];
  categories: string[];
};

const SCENARIO_SPECS: Record<"small-store" | "big-box" | "seasonal", ScenarioSpec> = {
  "small-store": {
    minSkus: 50,
    maxSkus: 90,
    marginRange: [4, 40],
    laborRange: [6, 35],
    sellThroughRange: [0.12, 0.62],
    daysRange: [2, 30],
    backroomRange: [10, 180],
    floorRange: [0, 60],
    categories: ["grocery", "apparel", "home", "beauty", "electronics"],
  },
  "big-box": {
    minSkus: 160,
    maxSkus: 260,
    marginRange: [2, 55],
    laborRange: [8, 60],
    sellThroughRange: [0.08, 0.72],
    daysRange: [3, 50],
    backroomRange: [20, 320],
    floorRange: [0, 90],
    categories: ["grocery", "apparel", "home", "beauty", "electronics", "toys", "sports"],
  },
  seasonal: {
    minSkus: 80,
    maxSkus: 170,
    marginRange: [1, 65],
    laborRange: [4, 90],
    sellThroughRange: [0.02, 0.95],
    daysRange: [1, 120],
    backroomRange: [10, 280],
    floorRange: [0, 100],
    categories: ["seasonal", "fashion", "electronics", "home", "beauty", "garden", "health"],
  },
};

function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return function random() {
    t += 0x6D2B79F5;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function randRange(rng: () => number, [min, max]: [number, number]) {
  return min + rng() * (max - min);
}

function randomInt(rng: () => number, [min, max]: [number, number]) {
  return Math.floor(randRange(rng, [min, max + 0.999999]));
}

function randomChoice<T>(rng: () => number, arr: T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

function formatSku(i: number): string {
  return `SKU${i.toString().padStart(4, "0")}`;
}

export async function generateScenario(scenario: "small-store" | "big-box" | "seasonal", outPath?: string): Promise<Store> {
  const seedMap: Record<string, number> = {
    "small-store": 424242,
    "big-box": 777777,
    seasonal: 101010,
  };

  const spec = SCENARIO_SPECS[scenario];
  const rng = mulberry32(seedMap[scenario]);

  const count = randomInt(rng, [spec.minSkus, spec.maxSkus]);

  const skus = Array.from({ length: count }, (_, i) => {
    const sellThrough = clamp(randRange(rng, spec.sellThroughRange) * 100, 0, 100) / 100;
    const inventoryFloor = randomInt(rng, spec.floorRange);
    const backroom = randomInt(rng, spec.backroomRange);
    const daysOnHand = randRange(rng, spec.daysRange);
    const laborMinutes = randRange(rng, spec.laborRange);
    const margin = randRange(rng, spec.marginRange);
    const recentSold = randomInt(rng, [Math.max(0, Math.round(daysOnHand - 2)), Math.max(1, Math.round(daysOnHand + 18))]);

    return {
      sku: formatSku(i + 1),
      margin_per_unit: Number(margin.toFixed(2)),
      sell_through_rate: Number(sellThrough.toFixed(4)),
      recent_units_sold_7d: Math.max(0, Math.round(recentSold)),
      inventory_backroom_units: Math.max(0, Math.round(backroom)),
      inventory_floor_units: inventoryFloor,
      floor_exposure_ratio: Number((inventoryFloor / Math.max(1, (inventoryFloor + backroom))).toFixed(4)),
      restock_labor_minutes: Number(laborMinutes.toFixed(2)),
      inventory_days_on_hand: Number(daysOnHand.toFixed(2)),
      category: randomChoice(rng, spec.categories),
    };
  });

  const store: Store = {
    store_id: scenario,
    skus: skus as Store["skus"],
  };

  if (outPath) {
    const absolute = path.resolve(process.cwd(), outPath);
    await writeFile(absolute, JSON.stringify(store, null, 2), "utf8");
  }

  return store;
}
