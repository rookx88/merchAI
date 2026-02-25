import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { enforceRole } from "@/lib/auth/rbac";

const schema = z.object({
  runId: z.string().optional(),
});

export async function POST(request: Request) {
  const roleCheck = enforceRole(request, "Associate");
  if (!roleCheck.ok) {
    return NextResponse.json({ error: roleCheck.error }, { status: roleCheck.status });
  }

  try {
    const payload = schema.parse(await request.json());
    const run =
      payload.runId
        ? await prisma.recommendationRun.findUnique({
            where: { id: payload.runId },
            include: { items: { include: { sku: true, zone: true } } },
          })
        : await prisma.recommendationRun.findFirst({
            orderBy: { createdAt: "desc" },
            include: { items: { include: { sku: true, zone: true } } },
          });

    if (!run) {
      return NextResponse.json({ error: "No recommendation run found" }, { status: 404 });
    }

    const totalPull = run.items.reduce((sum, item) => sum + item.pullUnits, 0);
    const grossProfit = run.items.reduce((sum, item) => sum + item.pullUnits * item.sku.contributionMarginPerUnit, 0);
    const topZone = run.items.reduce(
      (acc, item) => {
        const existing = acc.get(item.zone.name) ?? 0;
        acc.set(item.zone.name, existing + item.pullUnits);
        return acc;
      },
      new Map<string, number>(),
    );
    const topZoneName = Array.from(topZone.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "N/A";

    const summary = [
      `Run ${run.id} (${run.status}) recommends pulling ${totalPull} units with confidence ${run.overallConfidence.toFixed(2)}.`,
      `Projected gross profit contribution from pull plan is about $${grossProfit.toFixed(0)}.`,
      `${topZoneName} receives the largest pull concentration in this plan.`,
    ];

    return NextResponse.json({
      runId: run.id,
      status: run.status,
      summary,
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to generate summary", details: error instanceof Error ? error.message : "unknown" },
      { status: 400 },
    );
  }
}

