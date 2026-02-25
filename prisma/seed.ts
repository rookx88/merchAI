import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PRESETS, SKU_SEED, ZONE_RULES, ZONES } from "../src/lib/data/seedData";

const prisma = new PrismaClient();

async function main() {
  await prisma.approval.deleteMany();
  await prisma.alert.deleteMany();
  await prisma.executionFeedback.deleteMany();
  await prisma.recommendationItem.deleteMany();
  await prisma.recommendationRun.deleteMany();
  await prisma.user.deleteMany();
  await prisma.salesMetric.deleteMany();
  await prisma.inventoryPosition.deleteMany();
  await prisma.sku.deleteMany();
  await prisma.zoneRule.deleteMany();
  await prisma.zone.deleteMany();
  await prisma.weightPreset.deleteMany();
  await prisma.visionSpaceStub.deleteMany();

  await prisma.zone.createMany({
    data: ZONES.map((z) => ({
      id: z.id,
      name: z.name,
      capacityFacings: z.capacityFacings,
      priorityRank: z.priorityRank,
      zoneType: z.zoneType,
    })),
  });

  await prisma.zoneRule.createMany({
    data: ZONE_RULES.map((r) => ({
      zoneId: r.zoneId,
      eligibleCategories: r.eligibleCategories,
      minPrice: r.minPrice,
      maxPrice: r.maxPrice,
      requiredCampaignTags: r.requiredCampaignTags,
      campaignPriorityWeight: r.campaignPriorityWeight,
      minDistinctSkus: r.minDistinctSkus,
      maxSameBrandAdjacent: r.maxSameBrandAdjacent,
    })),
  });

  await prisma.user.createMany({
    data: [
      { email: "associate@store.local", name: "Alex Associate", role: "Associate" },
      { email: "manager@store.local", name: "Morgan Manager", role: "Manager" },
      { email: "admin@store.local", name: "Ari Admin", role: "Admin" },
    ],
  });

  for (const [presetName, weights] of Object.entries(PRESETS)) {
    await prisma.weightPreset.create({
      data: {
        presetName,
        ...weights,
      },
    });
  }

  for (const row of SKU_SEED) {
    const grossMarginPct = Number((((row.price - row.unitCost) / row.price) * 100).toFixed(1));
    const contributionMarginPerUnit = Number((row.price - row.unitCost).toFixed(2));
    const trendRatio = Number((row.velocity7d / Math.max(row.velocity28d / 4, 0.1)).toFixed(3));
    const weeksOfSupply = Number(
      ((row.backroomUnits + row.floorUnits) / Math.max(row.velocity7d, 0.5)).toFixed(3),
    );

    const sku = await prisma.sku.create({
      data: {
        skuCode: row.skuCode,
        name: row.name,
        brand: row.brand,
        category: row.category,
        subCategory: row.subCategory,
        price: row.price,
        unitCost: row.unitCost,
        grossMarginPct,
        contributionMarginPerUnit,
        markdownRisk: row.markdownRisk,
        widthCm: 8 + (row.price % 5),
        heightCm: 12 + (row.price % 7),
        depthCm: 6 + (row.unitCost % 4),
        campaignTags: row.campaignTags,
        storyGroup: row.storyGroup,
      },
    });

    await prisma.inventoryPosition.create({
      data: {
        skuId: sku.id,
        backroomUnits: row.backroomUnits,
        floorUnits: row.floorUnits,
        onOrderUnits: Math.floor(row.backroomUnits * 0.2),
        lastCountedAt: new Date(),
      },
    });

    await prisma.salesMetric.create({
      data: {
        skuId: sku.id,
        velocity7d: row.velocity7d,
        velocity28d: row.velocity28d,
        trendRatio,
        weeksOfSupply,
      },
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
    console.log(`Seeded ${SKU_SEED.length} SKUs across ${ZONES.length} zones.`);
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });

