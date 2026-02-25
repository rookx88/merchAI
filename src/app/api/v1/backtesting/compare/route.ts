import { NextResponse } from "next/server";
import { z } from "zod";
import { enforceRole } from "@/lib/auth/rbac";
import { compareRecentRuns } from "@/lib/engine/backtesting";

const schema = z.object({
  limit: z.number().int().min(2).max(20).optional(),
});

export async function POST(request: Request) {
  const roleCheck = enforceRole(request, "Manager");
  if (!roleCheck.ok) {
    return NextResponse.json({ error: roleCheck.error }, { status: roleCheck.status });
  }
  try {
    const payload = schema.parse(await request.json());
    const result = await compareRecentRuns(payload.limit ?? 6);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to compare backtesting runs", details: error instanceof Error ? error.message : "unknown" },
      { status: 400 },
    );
  }
}

