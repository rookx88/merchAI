import { NextResponse } from "next/server";
import { z } from "zod";
import { computeRecommendations } from "@/lib/engine/service";
import { prisma } from "@/lib/prisma";
import { enforceRole } from "@/lib/auth/rbac";

const computeSchema = z.object({
  storeId: z.string().default("STORE-001"),
  preset: z.enum(["Balanced", "Profit Max", "Brand Max"]).default("Balanced"),
  penaltyPreset: z.enum(["balanced", "variety_favoring", "campaign_favoring"]).optional(),
  storeStatus: z.enum(["GREEN", "YELLOW", "RED"]).optional(),
  targetDaysCover: z.number().min(1).max(14).default(7),
  constraints: z
    .object({
      enforceVariety: z.boolean().optional(),
      enforceCannibalization: z.boolean().optional(),
    })
    .optional(),
});

export async function POST(request: Request) {
  try {
    const roleCheck = enforceRole(request, "Associate");
    if (!roleCheck.ok) {
      return NextResponse.json({ error: roleCheck.error }, { status: roleCheck.status });
    }
    const body = computeSchema.parse(await request.json());
    const result = await computeRecommendations({
      storeId: body.storeId,
      preset: body.preset,
      penaltyPreset: body.penaltyPreset,
      storeStatus: body.storeStatus,
      targetDaysCover: body.targetDaysCover,
      enforceVariety: body.constraints?.enforceVariety,
      enforceCannibalization: body.constraints?.enforceCannibalization,
    });

    const zones = await prisma.zone.findMany();
    const zoneName = new Map(zones.map((z) => [z.id, z.name]));
    const pullList = result.items
      .filter((i) => i.pullUnits > 0)
      .sort((a, b) => b.zoneUtilityScore - a.zoneUtilityScore)
      .slice(0, 30)
      .map((item, index) => ({
        skuCode: item.skuCode,
        pullUnits: item.pullUnits,
        priority: index + 1,
        targetZones: [zoneName.get(item.zoneId) ?? item.zoneId],
        confidenceScore: item.confidenceScore,
      }));

    const grouped = new Map<string, Array<{ skuCode: string; facings: number; confidenceScore?: number }>>();
    for (const item of result.items) {
      const existing = grouped.get(item.zoneId) ?? [];
      existing.push({ skuCode: item.skuCode, facings: item.recommendedFacings, confidenceScore: item.confidenceScore });
      grouped.set(item.zoneId, existing);
    }
    const placementPlan = Array.from(grouped.entries()).map(([zoneId, allocations]) => {
      const zone = zones.find((z) => z.id === zoneId);
      return {
        zone: zone?.name ?? zoneId,
        usedFacings: allocations.reduce((acc, cur) => acc + cur.facings, 0),
        capacity: zone?.capacityFacings ?? 0,
        allocations,
      };
    });

    return NextResponse.json({
      runId: result.runId,
      status: result.status,
      overallConfidence: result.overallConfidence,
      objectiveScore: result.objectiveScore,
      pullList,
      placementPlan,
      safety: { violations: 0, blockedCandidates: result.blockedCandidates },
      staffing: result.staffing,
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to compute recommendations", details: error instanceof Error ? error.message : "unknown" },
      { status: 400 },
    );
  }
}

