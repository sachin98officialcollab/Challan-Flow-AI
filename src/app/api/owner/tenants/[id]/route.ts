import { NextResponse } from "next/server";
import { PlanTier, TenantStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requirePlatformOwner } from "@/lib/guard";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requirePlatformOwner();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = await request.json();

    const existing = await prisma.tenant.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Tenant not found." }, { status: 404 });
    }

    const updateData: {
      status?: TenantStatus;
      planTier?: PlanTier;
      trialEndsAt?: Date | null;
    } = {};

    if (body.status) {
      const validStatuses: TenantStatus[] = ["PENDING", "ACTIVE", "SUSPENDED"];
      if (!validStatuses.includes(body.status)) {
        return NextResponse.json({ error: "Invalid status value." }, { status: 400 });
      }
      updateData.status = body.status;
    }

    if (body.planTier) {
      const validPlans: PlanTier[] = ["STARTER", "GROWTH", "ENTERPRISE"];
      if (!validPlans.includes(body.planTier)) {
        return NextResponse.json({ error: "Invalid planTier value." }, { status: 400 });
      }
      updateData.planTier = body.planTier;
    }

    if (body.trialDays !== undefined) {
      const days = Number(body.trialDays);
      if (!Number.isNaN(days) && days > 0) {
        updateData.trialEndsAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
      } else if (body.trialDays === null) {
        updateData.trialEndsAt = null;
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const tenant = await tx.tenant.update({
        where: { id },
        data: updateData,
      });

      await tx.auditLog.create({
        data: {
          tenantId: tenant.id,
          actorId: auth.session.user.id,
          action: "OWNER_UPDATED_TENANT",
          entityType: "Tenant",
          entityId: tenant.id,
          metadata: {
            previousStatus: existing.status,
            newStatus: tenant.status,
            previousPlan: existing.planTier,
            newPlan: tenant.planTier,
          },
        },
      });

      return tenant;
    });

    return NextResponse.json({ tenant: updated });
  } catch (error) {
    console.error("Owner tenant update error:", error);
    return NextResponse.json(
      { error: "Failed to update tenant." },
      { status: 500 },
    );
  }
}
