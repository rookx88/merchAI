import { NextResponse } from "next/server";
import { z } from "zod";
import { approveRun } from "@/lib/engine/service";
import { enforceRole, getOrCreateDemoUser } from "@/lib/auth/rbac";

const approveSchema = z.object({
  comments: z.string().optional(),
});

type Params = { params: Promise<{ runId: string }> };

export async function POST(request: Request, { params }: Params) {
  const roleCheck = enforceRole(request, "Manager");
  if (!roleCheck.ok) {
    return NextResponse.json({ error: roleCheck.error }, { status: roleCheck.status });
  }
  try {
    const body = approveSchema.parse(await request.json());
    const { runId } = await params;
    const user = await getOrCreateDemoUser(request);
    const approval = await approveRun({
      runId,
      approverId: user.id,
      comments: body.comments,
    });
    return NextResponse.json({ approval });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to approve run", details: error instanceof Error ? error.message : "unknown" },
      { status: 400 },
    );
  }
}

