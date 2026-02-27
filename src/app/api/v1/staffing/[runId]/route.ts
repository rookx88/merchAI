import { NextResponse } from "next/server";
import { enforceRole } from "@/lib/auth/rbac";
import { getStaffingTimelineForRun } from "@/lib/engine/staffingAgent";

type Params = { params: Promise<{ runId: string }> };

export async function GET(request: Request, { params }: Params) {
  const roleCheck = enforceRole(request, "Associate");
  if (!roleCheck.ok) {
    return NextResponse.json({ error: roleCheck.error }, { status: roleCheck.status });
  }
  try {
    const { runId } = await params;
    const timeline = await getStaffingTimelineForRun(runId);
    return NextResponse.json(timeline);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch staffing timeline", details: error instanceof Error ? error.message : "unknown" },
      { status: 400 },
    );
  }
}

