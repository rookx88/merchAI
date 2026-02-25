import { NextResponse } from "next/server";
import { enforceRole } from "@/lib/auth/rbac";
import { publishRun } from "@/lib/engine/service";

type Params = { params: Promise<{ runId: string }> };

export async function POST(request: Request, { params }: Params) {
  const roleCheck = enforceRole(request, "Manager");
  if (!roleCheck.ok) {
    return NextResponse.json({ error: roleCheck.error }, { status: roleCheck.status });
  }
  try {
    const { runId } = await params;
    const run = await publishRun(runId);
    return NextResponse.json({ runId: run.id, status: run.status });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to publish run", details: error instanceof Error ? error.message : "unknown" },
      { status: 400 },
    );
  }
}

