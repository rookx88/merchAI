import { prisma } from "@/lib/prisma";
import { computeRecommendations } from "@/lib/engine/service";
import { simulateScenarios } from "@/lib/engine/service";
import { compareRecentRuns } from "@/lib/engine/backtesting";

export async function ensureSeeded() {
  const skuCount = await prisma.sku.count();
  return skuCount > 0;
}

export async function getOverview() {
  const [zones, inventory, skus] = await Promise.all([
    prisma.zone.findMany(),
    prisma.inventoryPosition.findMany(),
    prisma.sku.findMany(),
  ]);
  const totalBackroom = inventory.reduce((acc, row) => acc + row.backroomUnits, 0);
  const totalFloor = inventory.reduce((acc, row) => acc + row.floorUnits, 0);
  const markdownExposure = skus.reduce((acc, sku) => acc + sku.markdownRisk * sku.unitCost * 5, 0);
  return { zones, totalBackroom, totalFloor, markdownExposure: Number(markdownExposure.toFixed(2)) };
}

export async function getLatestRun() {
  return prisma.recommendationRun.findFirst({
    orderBy: { createdAt: "desc" },
    include: { items: { include: { sku: true, zone: true } } },
  });
}

export async function getOrComputeRun() {
  const latest = await getLatestRun();
  if (latest) return latest;
  await computeRecommendations({
    storeId: "STORE-001",
    preset: "Balanced",
    targetDaysCover: 7,
    enforceVariety: true,
    enforceCannibalization: true,
  });
  return getLatestRun();
}

export async function getScenarioRows() {
  return simulateScenarios({
    storeId: "STORE-001",
    scenarios: ["Balanced", "Profit Max", "Brand Max"],
    horizonDays: 7,
  });
}

export async function getActiveAlerts() {
  return prisma.alert.findMany({
    where: { resolved: false },
    orderBy: { createdAt: "desc" },
    take: 8,
  });
}

export async function getBacktestingSnapshot() {
  return compareRecentRuns(4);
}

