import { NextResponse } from "next/server";
import { Unit } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireTenantSession } from "@/lib/guard";
import { canViewFinancials } from "@/lib/access";
import { round2, round3 } from "@/lib/jobwork-math";

export async function GET() {
  const auth = await requireTenantSession();
  if (!auth.ok) return auth.response;

  const showFinancials = canViewFinancials(auth.session.user.role);

  try {
    const lots = await prisma.materialLot.findMany({
      where: { tenantId: auth.session.tenant.id },
      orderBy: { createdAt: "desc" },
    });
    if (!showFinancials) {
      return NextResponse.json({
        lots: lots.map((lot) => ({ ...lot, unitValue: 0 })),
      });
    }
    return NextResponse.json({ lots });
  } catch (error) {
    console.error("Lots GET error:", error);
    return NextResponse.json(
      { error: "Failed to load material lots." },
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

  const showFinancials = canViewFinancials(auth.session.user.role);

  try {
    const body = await request.json();
    const lotCode = String(body.lotCode ?? "").trim().toUpperCase();
    const itemName = String(body.itemName ?? "").trim();
    const hsnCode = String(body.hsnCode ?? "").trim() || null;
    const unitRaw = String(body.unit ?? "MTR").toUpperCase();
    const initialQty = round3(Number(body.initialQty));
    const unitValue = showFinancials ? round2(Number(body.unitValue ?? 0)) : 0;

    if (!lotCode || !itemName) {
      return NextResponse.json(
        { error: "Lot code and item name are required." },
        { status: 400 },
      );
    }

    if (!Number.isFinite(initialQty) || initialQty <= 0) {
      return NextResponse.json(
        { error: "Initial quantity must be greater than 0." },
        { status: 400 },
      );
    }

    const validUnits: Unit[] = ["MTR", "KG", "PCS", "ROLL"];
    const unit: Unit = validUnits.includes(unitRaw as Unit)
      ? (unitRaw as Unit)
      : "MTR";

    const lot = await prisma.$transaction(async (tx) => {
      const created = await tx.materialLot.create({
        data: {
          tenantId: auth.session.tenant.id,
          lotCode,
          itemName,
          hsnCode,
          unit,
          unitValue: Number.isFinite(unitValue) && unitValue >= 0 ? unitValue : 0,
          initialQty,
          inHouseQty: initialQty,
          atJobWorkQty: 0,
          wastageQty: 0,
          status: "IN_HOUSE",
        },
      });

      await tx.auditLog.create({
        data: {
          tenantId: auth.session.tenant.id,
          actorId: auth.session.user.id,
          action: "LOT_CREATED",
          entityType: "MaterialLot",
          entityId: created.id,
          metadata: {
            lotCode: created.lotCode,
            itemName: created.itemName,
            initialQty: created.initialQty.toString(),
          },
        },
      });

      return created;
    });

    return NextResponse.json(
      { lot: showFinancials ? lot : { ...lot, unitValue: 0 } },
      { status: 201 },
    );
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "P2002"
    ) {
      return NextResponse.json(
        { error: "Lot code already exists in this factory." },
        { status: 409 },
      );
    }
    console.error("Lot POST error:", error);
    return NextResponse.json(
      { error: "Failed to create material lot." },
      { status: 500 },
    );
  }
}
