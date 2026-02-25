import { NextResponse } from "next/server";
import { enforceRole } from "@/lib/auth/rbac";
import { exportActionSheet } from "@/lib/engine/service";

type Params = { params: Promise<{ runId: string }> };

export async function GET(request: Request, { params }: Params) {
  const roleCheck = enforceRole(request, "Associate");
  if (!roleCheck.ok) {
    return NextResponse.json({ error: roleCheck.error }, { status: roleCheck.status });
  }
  try {
    const { runId } = await params;
    const rows = await exportActionSheet(runId);
    return NextResponse.json({ runId, rows });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to export action sheet", details: error instanceof Error ? error.message : "unknown" },
      { status: 400 },
    );
  }
}

