import { NextResponse } from "next/server";
import type { IndustryType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireTenantSession } from "@/lib/guard";

const VALID_INDUSTRIES: IndustryType[] = [
  "TEXTILE",
  "ENGINEERING",
  "PACKAGING",
  "OTHER",
];

export async function GET() {
  const auth = await requireTenantSession(["FACTORY_ADMIN"]);
  if (!auth.ok) return auth.response;

  const tenant = await prisma.tenant.findUnique({
    where: { id: auth.session.tenant.id },
  });
  return NextResponse.json({ tenant });
}

export async function PATCH(request: Request) {
  const auth = await requireTenantSession(["FACTORY_ADMIN"]);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const name = String(body.name ?? "").trim();
    const gstin = String(body.gstin ?? "").trim().toUpperCase() || null;
    const city = String(body.city ?? "").trim() || null;
    const address = String(body.address ?? "").trim() || null;
    const industryRaw = String(body.industryType ?? "TEXTILE").toUpperCase();

    if (!name) {
      return NextResponse.json(
        { error: "Factory name is required." },
        { status: 400 },
      );
    }

    const industryType: IndustryType = VALID_INDUSTRIES.includes(
      industryRaw as IndustryType,
    )
      ? (industryRaw as IndustryType)
      : "TEXTILE";

    const tenant = await prisma.$transaction(async (tx) => {
      const updated = await tx.tenant.update({
        where: { id: auth.session.tenant.id },
        data: {
          name,
          gstin,
          city,
          address,
          industryType,
        },
      });

      await tx.auditLog.create({
        data: {
          tenantId: auth.session.tenant.id,
          actorId: auth.session.user.id,
          action: "TENANT_SETTINGS_UPDATED",
          entityType: "Tenant",
          entityId: updated.id,
          metadata: { name: updated.name, gstin: updated.gstin, city: updated.city },
        },
      });

      return updated;
    });

    return NextResponse.json({ tenant });
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "P2002"
    ) {
      return NextResponse.json(
        { error: "This GSTIN is already registered to another workspace." },
        { status: 409 },
      );
    }
    console.error("Settings PATCH error:", error);
    return NextResponse.json(
      { error: "Failed to save factory settings." },
      { status: 500 },
    );
  }
}
