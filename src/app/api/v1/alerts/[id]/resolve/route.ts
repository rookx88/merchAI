import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { enforceRole } from "@/lib/auth/rbac";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const roleCheck = enforceRole(request, "Manager");
  if (!roleCheck.ok) {
    return NextResponse.json({ error: roleCheck.error }, { status: roleCheck.status });
  }
  try {
    const { id } = await params;
    const alert = await prisma.alert.update({
      where: { id },
      data: { resolved: true, resolvedAt: new Date() },
    });
    return NextResponse.json({ alert });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to resolve alert", details: error instanceof Error ? error.message : "unknown" },
      { status: 400 },
    );
  }
}

