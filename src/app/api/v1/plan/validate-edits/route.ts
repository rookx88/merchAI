import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { enforceRole } from "@/lib/auth/rbac";

const schema = z.object({
  runId: z.string(),
  edits: z
    .array(
      z.object({
        zoneId: z.string(),
        skuId: z.string(),
        facings: z.number().int().min(0),
      }),
    )
    .min(1),
});

export async function POST(request: Request) {
  const roleCheck = enforceRole(request, "Manager");
  if (!roleCheck.ok) {
    return NextResponse.json({ error: roleCheck.error }, { status: roleCheck.status });
  }

  try {
    const payload = schema.parse(await request.json());
    const zones = await prisma.zone.findMany();
    const skus = await prisma.sku.findMany({
      include: { inventoryPosition: true },
    });
    const zoneRules = await prisma.zoneRule.findMany();

    const zoneMap = new Map(zones.map((z) => [z.id, z]));
    const ruleMap = new Map(zoneRules.map((r) => [r.zoneId, r]));
    const skuMap = new Map(skus.map((s) => [s.id, s]));

    const violations: Array<{ code: string; zoneId: string; skuId: string; detail: string }> = [];
    const usageByZone = new Map<string, number>();

    for (const edit of payload.edits) {
      usageByZone.set(edit.zoneId, (usageByZone.get(edit.zoneId) ?? 0) + edit.facings);
      const zone = zoneMap.get(edit.zoneId);
      const sku = skuMap.get(edit.skuId);
      const rule = ruleMap.get(edit.zoneId);
      if (!zone || !sku || !rule) {
        violations.push({
          code: "UNKNOWN_REFERENCE",
          zoneId: edit.zoneId,
          skuId: edit.skuId,
          detail: "Zone, SKU, or rule not found.",
        });
        continue;
      }
      if (!(rule.eligibleCategories as string[]).includes(sku.category)) {
        violations.push({
          code: "CATEGORY_INELIGIBLE",
          zoneId: zone.id,
          skuId: sku.id,
          detail: `Category ${sku.category} is not eligible for ${zone.name}.`,
        });
      }
      if (sku.price < rule.minPrice || sku.price > rule.maxPrice) {
        violations.push({
          code: "PRICE_OUT_OF_BAND",
          zoneId: zone.id,
          skuId: sku.id,
          detail: `Price ${sku.price} is out of configured zone band.`,
        });
      }
      const available = sku.inventoryPosition?.backroomUnits ?? 0;
      if (edit.facings > available + (sku.inventoryPosition?.floorUnits ?? 0)) {
        violations.push({
          code: "INSUFFICIENT_STOCK",
          zoneId: zone.id,
          skuId: sku.id,
          detail: "Requested facings exceed available stock depth.",
        });
      }
    }

    for (const [zoneId, used] of usageByZone.entries()) {
      const zone = zoneMap.get(zoneId);
      if (zone && used > zone.capacityFacings) {
        violations.push({
          code: "ZONE_CAPACITY_EXCEEDED",
          zoneId,
          skuId: "-",
          detail: `${zone.name} capacity exceeded (${used}/${zone.capacityFacings}).`,
        });
      }
    }

    const impactScore = Number(
      (
        100 -
        Math.min(100, violations.length * 8) -
        Math.min(30, Math.round(payload.edits.length / 3))
      ).toFixed(2),
    );

    return NextResponse.json({
      runId: payload.runId,
      isValid: violations.length === 0,
      violationCount: violations.length,
      projectedImpactScore: impactScore,
      violations,
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Invalid edit payload", details: error instanceof Error ? error.message : "unknown" },
      { status: 400 },
    );
  }
}

