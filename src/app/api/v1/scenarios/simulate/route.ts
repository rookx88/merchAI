import { NextResponse } from "next/server";
import { z } from "zod";
import { simulateScenarios } from "@/lib/engine/service";
import { enforceRole } from "@/lib/auth/rbac";

const simulateSchema = z.object({
  storeId: z.string().default("STORE-001"),
  scenarios: z.array(z.enum(["Balanced", "Profit Max", "Brand Max"])).min(1),
  horizonDays: z.number().min(1).max(14).default(7),
});

function buildNarrative(results: Array<{ scenario: string; projectedGrossProfit: number; projectedUnits: number }>) {
  const byProfit = [...results].sort((a, b) => b.projectedGrossProfit - a.projectedGrossProfit);
  const byUnits = [...results].sort((a, b) => b.projectedUnits - a.projectedUnits);
  return `${byProfit[0].scenario} leads gross profit while ${byUnits[0].scenario} drives the highest projected unit sales over 7 days.`;
}

export async function POST(request: Request) {
  try {
    const roleCheck = enforceRole(request, "Associate");
    if (!roleCheck.ok) {
      return NextResponse.json({ error: roleCheck.error }, { status: roleCheck.status });
    }
    const body = simulateSchema.parse(await request.json());
    const results = await simulateScenarios({
      storeId: body.storeId,
      scenarios: body.scenarios,
      horizonDays: body.horizonDays,
    });
    return NextResponse.json({
      results,
      narrative: buildNarrative(results),
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Scenario simulation failed", details: error instanceof Error ? error.message : "unknown" },
      { status: 400 },
    );
  }
}

