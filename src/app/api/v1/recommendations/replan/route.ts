import { NextResponse } from "next/server";
import { z } from "zod";
import { enforceRole } from "@/lib/auth/rbac";
import { replanFromFeedback } from "@/lib/engine/service";

const replanSchema = z.object({
  runId: z.string(),
  storeId: z.string().default("STORE-001"),
  preset: z.enum(["Balanced", "Profit Max", "Brand Max"]).default("Balanced"),
  targetDaysCover: z.number().min(1).max(14).default(7),
});

export async function POST(request: Request) {
  const roleCheck = enforceRole(request, "Associate");
  if (!roleCheck.ok) {
    return NextResponse.json({ error: roleCheck.error }, { status: roleCheck.status });
  }

  try {
    const payload = replanSchema.parse(await request.json());
    const result = await replanFromFeedback(payload);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to create replan alternatives", details: error instanceof Error ? error.message : "unknown" },
      { status: 400 },
    );
  }
}

