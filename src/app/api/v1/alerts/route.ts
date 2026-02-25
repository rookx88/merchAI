import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { enforceRole } from "@/lib/auth/rbac";

const createAlertSchema = z.object({
  type: z.string(),
  severity: z.enum(["INFO", "WARNING", "ERROR"]).default("INFO"),
  message: z.string(),
  runId: z.string().optional(),
});

export async function GET(request: Request) {
  const roleCheck = enforceRole(request, "Associate");
  if (!roleCheck.ok) {
    return NextResponse.json({ error: roleCheck.error }, { status: roleCheck.status });
  }

  const { searchParams } = new URL(request.url);
  const resolvedParam = searchParams.get("resolved");
  const runId = searchParams.get("runId");
  const severity = searchParams.get("severity");
  const alerts = await prisma.alert.findMany({
    where: {
      resolved:
        resolvedParam === null ? undefined : resolvedParam === "true" ? true : resolvedParam === "false" ? false : undefined,
      runId: runId ?? undefined,
      severity: severity === "INFO" || severity === "WARNING" || severity === "ERROR" ? severity : undefined,
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return NextResponse.json({ alerts });
}

export async function POST(request: Request) {
  const roleCheck = enforceRole(request, "Manager");
  if (!roleCheck.ok) {
    return NextResponse.json({ error: roleCheck.error }, { status: roleCheck.status });
  }

  try {
    const payload = createAlertSchema.parse(await request.json());
    const alert = await prisma.alert.create({ data: payload });
    return NextResponse.json({ alert });
  } catch (error) {
    return NextResponse.json(
      { error: "Invalid alert payload", details: error instanceof Error ? error.message : "unknown" },
      { status: 400 },
    );
  }
}

