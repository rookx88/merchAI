import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { enforceRole } from "@/lib/auth/rbac";

const visionSchema = z.object({
  imageRef: z.string(),
  zoneHint: z.string().optional(),
  estimatedOpenFacings: z.number().int().min(0).max(40).optional(),
});

export async function POST(request: Request) {
  try {
    const roleCheck = enforceRole(request, "Associate");
    if (!roleCheck.ok) {
      return NextResponse.json({ error: roleCheck.error }, { status: roleCheck.status });
    }
    const body = visionSchema.parse(await request.json());
    const zone = await prisma.zone.findFirst({
      where: body.zoneHint ? { OR: [{ id: body.zoneHint }, { name: body.zoneHint }] } : undefined,
      orderBy: { priorityRank: "asc" },
    });

    const payload = {
      requestId: crypto.randomUUID(),
      imageRef: body.imageRef,
      zoneGuess: zone?.id ?? "Z1",
      estimatedOpenFacings: body.estimatedOpenFacings ?? 8,
      confidence: body.zoneHint ? 0.76 : 0.58,
    };

    await prisma.visionSpaceStub.create({ data: payload });

    return NextResponse.json({
      ...payload,
      nextAction: "Call /api/v1/recommendations/compute with inferred zone capacity delta.",
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Vision estimate payload invalid", details: error instanceof Error ? error.message : "unknown" },
      { status: 400 },
    );
  }
}

