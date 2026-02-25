import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { enforceRole } from "@/lib/auth/rbac";

const ingestSchema = z.object({
  storeId: z.string(),
  zones: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      capacityFacings: z.number(),
      priorityRank: z.number(),
      zoneType: z.string(),
    }),
  ),
  zoneRules: z.array(
    z.object({
      zoneId: z.string(),
      eligibleCategories: z.array(z.string()),
      minPrice: z.number(),
      maxPrice: z.number(),
      requiredCampaignTags: z.array(z.string()),
      campaignPriorityWeight: z.number(),
      minDistinctSkus: z.number(),
      maxSameBrandAdjacent: z.number(),
    }),
  ),
  skus: z.array(z.record(z.string(), z.unknown())),
  inventoryPosition: z.array(z.record(z.string(), z.unknown())),
  salesMetrics: z.array(z.record(z.string(), z.unknown())),
});

export async function POST(request: Request) {
  try {
    const roleCheck = enforceRole(request, "Admin");
    if (!roleCheck.ok) {
      return NextResponse.json({ error: roleCheck.error }, { status: roleCheck.status });
    }
    const body = ingestSchema.parse(await request.json());

    await prisma.zoneRule.deleteMany();
    await prisma.zone.deleteMany();

    await prisma.zone.createMany({
      data: body.zones.map((zone) => ({
        id: zone.id,
        name: zone.name,
        capacityFacings: zone.capacityFacings,
        priorityRank: zone.priorityRank,
        zoneType: zone.zoneType,
      })),
    });

    await prisma.zoneRule.createMany({
      data: body.zoneRules.map((rule) => ({
        zoneId: rule.zoneId,
        eligibleCategories: rule.eligibleCategories,
        minPrice: rule.minPrice,
        maxPrice: rule.maxPrice,
        requiredCampaignTags: rule.requiredCampaignTags,
        campaignPriorityWeight: rule.campaignPriorityWeight,
        minDistinctSkus: rule.minDistinctSkus,
        maxSameBrandAdjacent: rule.maxSameBrandAdjacent,
      })),
    });

    return NextResponse.json({
      status: "ok",
      ingestedCounts: {
        zones: body.zones.length,
        zoneRules: body.zoneRules.length,
        skus: body.skus.length,
        inventoryRows: body.inventoryPosition.length,
        salesRows: body.salesMetrics.length,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Invalid ingest payload", details: error instanceof Error ? error.message : "unknown" },
      { status: 400 },
    );
  }
}

