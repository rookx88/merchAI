import { prisma } from "@/lib/prisma";

export type DemoRole = "Associate" | "Manager" | "Admin";

const roleRank: Record<DemoRole, number> = {
  Associate: 1,
  Manager: 2,
  Admin: 3,
};

export function getRoleFromRequest(request: Request): DemoRole {
  const raw = request.headers.get("x-user-role") ?? "Manager";
  if (raw === "Associate" || raw === "Manager" || raw === "Admin") {
    return raw;
  }
  return "Manager";
}

export async function getOrCreateDemoUser(request: Request) {
  const role = getRoleFromRequest(request);
  const userId = request.headers.get("x-user-id");
  if (userId) {
    const byId = await prisma.user.findUnique({ where: { id: userId } });
    if (byId) return byId;
  }

  const email = request.headers.get("x-user-email") ?? `${role.toLowerCase()}@store.local`;
  const name = request.headers.get("x-user-name") ?? `Demo ${role}`;
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return existing;
  return prisma.user.create({
    data: { email, name, role },
  });
}

export function enforceRole(request: Request, minimum: DemoRole): { ok: true } | { ok: false; status: number; error: string } {
  const current = getRoleFromRequest(request);
  if (roleRank[current] >= roleRank[minimum]) {
    return { ok: true };
  }
  return {
    ok: false,
    status: 403,
    error: `Requires ${minimum} role or higher. Current role: ${current}.`,
  };
}

