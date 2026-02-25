import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { enforceRole } from "@/lib/auth/rbac";

const feedbackSchema = z.object({
  runId: z.string(),
  entries: z.array(
    z.object({
      skuCode: z.string(),
      zone: z.string(),
      executed: z.boolean(),
      notExecutedReason: z.string().optional(),
      outcome2472h: z.enum(["sold_fast", "steady", "didnt_move"]).optional(),
      notes: z.string().optional(),
    }),
  ),
});

export async function POST(request: Request) {
  try {
    const roleCheck = enforceRole(request, "Associate");
    if (!roleCheck.ok) {
      return NextResponse.json({ error: roleCheck.error }, { status: roleCheck.status });
    }
    const body = feedbackSchema.parse(await request.json());
    let saved = 0;

    for (const entry of body.entries) {
      const sku = await prisma.sku.findUnique({ where: { skuCode: entry.skuCode } });
      const zone = await prisma.zone.findFirst({
        where: { OR: [{ id: entry.zone }, { name: entry.zone }] },
      });
      if (!sku || !zone) continue;
      await prisma.executionFeedback.create({
        data: {
          runId: body.runId,
          skuId: sku.id,
          zoneId: zone.id,
          executed: entry.executed,
          notExecutedReason: entry.notExecutedReason,
          outcome2472h: entry.outcome2472h,
          notes: entry.notes,
        },
      });
      saved += 1;
    }

    return NextResponse.json({ status: "ok", savedEntries: saved });
  } catch (error) {
    return NextResponse.json(
      { error: "Feedback payload invalid", details: error instanceof Error ? error.message : "unknown" },
      { status: 400 },
    );
  }
}

