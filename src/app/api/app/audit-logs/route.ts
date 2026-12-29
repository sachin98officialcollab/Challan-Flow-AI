import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTenantSession } from "@/lib/guard";
import { canViewFinancials } from "@/lib/access";

export async function GET() {
  const auth = await requireTenantSession();
  if (!auth.ok) return auth.response;

  const showFinancials = canViewFinancials(auth.session.user.role);

  try {
    const [logs, users] = await Promise.all([
      prisma.auditLog.findMany({
        where: { tenantId: auth.session.tenant.id },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      prisma.user.findMany({
        where: { tenantId: auth.session.tenant.id },
        select: { id: true, name: true, role: true },
      }),
    ]);

    const userMap = new Map(users.map((u) => [u.id, u]));

    const sanitized = logs
      .filter((log) => showFinancials || log.entityType !== "DebitNote")
      .map((log) => {
        const actor = log.actorId ? userMap.get(log.actorId) : null;
        return {
          id: log.id,
          action: log.action,
          entityType: log.entityType,
          entityId: log.entityId,
          metadata: showFinancials ? log.metadata : {},
          createdAt: log.createdAt,
          actorName: actor?.name ?? "System",
          actorRole: actor?.role ?? "SYSTEM",
        };
      });

    return NextResponse.json({ logs: sanitized });
  } catch (error) {
    console.error("Tenant audit logs GET error:", error);
    return NextResponse.json(
      { error: "Failed to load activity logs." },
      { status: 500 },
    );
  }
}
