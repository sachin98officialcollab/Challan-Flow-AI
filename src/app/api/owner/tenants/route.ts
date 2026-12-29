import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePlatformOwner } from "@/lib/guard";

export async function GET() {
  const auth = await requirePlatformOwner();
  if (!auth.ok) return auth.response;

  try {
    const [tenants, totalChallans, totalUsers, recentLogs] = await Promise.all([
      prisma.tenant.findMany({
        orderBy: [{ status: "asc" }, { createdAt: "desc" }],
        include: {
          users: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
              role: true,
              isActive: true,
            },
          },
          _count: {
            select: {
              parties: true,
              lots: true,
              challans: true,
              debitNotes: true,
            },
          },
        },
      }),
      prisma.challan.count(),
      prisma.user.count({ where: { role: { not: "PLATFORM_OWNER" } } }),
      prisma.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 25,
        include: {
          tenant: { select: { name: true } },
        },
      }),
    ]);

    const summary = {
      totalTenants: tenants.length,
      pendingTenants: tenants.filter((t) => t.status === "PENDING").length,
      activeTenants: tenants.filter((t) => t.status === "ACTIVE").length,
      suspendedTenants: tenants.filter((t) => t.status === "SUSPENDED").length,
      totalChallans,
      totalUsers,
    };

    return NextResponse.json({ summary, tenants, recentLogs });
  } catch (error) {
    console.error("Owner tenants fetch error:", error);
    return NextResponse.json(
      { error: "Failed to load platform tenants." },
      { status: 500 },
    );
  }
}
