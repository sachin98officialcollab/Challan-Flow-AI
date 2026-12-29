import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTenantSession } from "@/lib/guard";

export async function GET() {
  const auth = await requireTenantSession();
  if (!auth.ok) return auth.response;

  try {
    const parties = await prisma.party.findMany({
      where: { tenantId: auth.session.tenant.id },
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: { challans: true, debitNotes: true },
        },
      },
    });
    return NextResponse.json({ parties });
  } catch (error) {
    console.error("Parties GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch job-work parties." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireTenantSession([
    "FACTORY_ADMIN",
    "FLOOR_SUPERVISOR",
    "ACCOUNTANT",
  ]);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const name = String(body.name ?? "").trim();
    const gstin = String(body.gstin ?? "").trim().toUpperCase() || null;
    const phone = String(body.phone ?? "").trim() || null;
    const city = String(body.city ?? "").trim() || null;
    const processType = String(body.processType ?? "Job Work").trim();
    const allowedWastagePct = Number(body.allowedWastagePct ?? 3);
    const creditDays = Number(body.creditDays ?? 30);

    if (!name) {
      return NextResponse.json(
        { error: "Party / job-worker name is required." },
        { status: 400 },
      );
    }

    if (
      !Number.isFinite(allowedWastagePct) ||
      allowedWastagePct < 0 ||
      allowedWastagePct > 50
    ) {
      return NextResponse.json(
        { error: "Allowed wastage % must be between 0 and 50." },
        { status: 400 },
      );
    }

    const party = await prisma.$transaction(async (tx) => {
      const created = await tx.party.create({
        data: {
          tenantId: auth.session.tenant.id,
          name,
          gstin,
          phone,
          city,
          processType,
          allowedWastagePct,
          creditDays: Number.isFinite(creditDays) && creditDays >= 0 ? Math.round(creditDays) : 30,
        },
      });

      await tx.auditLog.create({
        data: {
          tenantId: auth.session.tenant.id,
          actorId: auth.session.user.id,
          action: "PARTY_CREATED",
          entityType: "Party",
          entityId: created.id,
          metadata: { name: created.name, processType: created.processType },
        },
      });

      return created;
    });

    return NextResponse.json({ party }, { status: 201 });
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "P2002"
    ) {
      return NextResponse.json(
        { error: "A party with this name already exists in your factory." },
        { status: 409 },
      );
    }
    console.error("Party POST error:", error);
    return NextResponse.json(
      { error: "Failed to create job-work party." },
      { status: 500 },
    );
  }
}
