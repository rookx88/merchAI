import { NextResponse } from "next/server";
import { enforceRole } from "@/lib/auth/rbac";
import { submitRunForReview } from "@/lib/engine/service";

type Params = { params: Promise<{ runId: string }> };

export async function POST(request: Request, { params }: Params) {
  const roleCheck = enforceRole(request, "Associate");
  if (!roleCheck.ok) {
    return NextResponse.json({ error: roleCheck.error }, { status: roleCheck.status });
  }
  try {
    const { runId } = await params;
    const run = await submitRunForReview(runId);
    return NextResponse.json({ runId: run.id, status: run.status });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to submit for review", details: error instanceof Error ? error.message : "unknown" },
      { status: 400 },
    );
  }
}

