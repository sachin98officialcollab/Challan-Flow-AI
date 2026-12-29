import { NextResponse } from "next/server";
import { DebitNoteStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireTenantSession } from "@/lib/guard";
import { round2 } from "@/lib/jobwork-math";

export async function GET() {
  const auth = await requireTenantSession(["FACTORY_ADMIN", "ACCOUNTANT"]);
  if (!auth.ok) return auth.response;

  try {
    const debitNotes = await prisma.debitNote.findMany({
      where: { tenantId: auth.session.tenant.id },
      include: {
        party: { select: { name: true, gstin: true } },
        challan: { select: { challanNo: true, challanDate: true, status: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ debitNotes });
  } catch (error) {
    console.error("Debit notes GET error:", error);
    return NextResponse.json(
      { error: "Failed to load debit notes." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await requireTenantSession(["FACTORY_ADMIN", "ACCOUNTANT"]);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const id = String(body.id ?? "").trim();
    const statusRaw = body.status
      ? String(body.status).trim().toUpperCase()
      : undefined;
    const adjustedAmount =
      body.deductionAmount !== undefined && body.deductionAmount !== null
        ? round2(Number(body.deductionAmount))
        : undefined;
    const reason = body.reason ? String(body.reason).trim() : undefined;

    if (!id) {
      return NextResponse.json(
        { error: "Debit note id is required." },
        { status: 400 },
      );
    }

    if (statusRaw && statusRaw !== "ISSUED" && statusRaw !== "SETTLED") {
      return NextResponse.json(
        { error: "Status must be ISSUED or SETTLED." },
        { status: 400 },
      );
    }

    const status = statusRaw as DebitNoteStatus | undefined;

    if (
      adjustedAmount !== undefined &&
      (!Number.isFinite(adjustedAmount) || adjustedAmount < 0)
    ) {
      return NextResponse.json(
        { error: "Adjusted deduction amount must be 0 or greater." },
        { status: 400 },
      );
    }

    const existing = await prisma.debitNote.findFirst({
      where: { id, tenantId: auth.session.tenant.id },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Debit note not found." },
        { status: 404 },
      );
    }

    if (existing.status === "SETTLED" && adjustedAmount !== undefined) {
      return NextResponse.json(
        {
          error:
            "Reopen debit note to ISSUED before adjusting the deduction amount.",
        },
        { status: 400 },
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const dn = await tx.debitNote.update({
        where: { id },
        data: {
          ...(status ? { status } : {}),
          ...(adjustedAmount !== undefined
            ? { deductionAmount: adjustedAmount }
            : {}),
          ...(reason ? { reason } : {}),
        },
      });

      await tx.auditLog.create({
        data: {
          tenantId: auth.session.tenant.id,
          actorId: auth.session.user.id,
          action: "DEBIT_NOTE_UPDATED",
          entityType: "DebitNote",
          entityId: dn.id,
          metadata: {
            debitNoteNo: dn.debitNoteNo,
            previousStatus: existing.status,
            status: dn.status,
            deductionAmount: dn.deductionAmount.toString(),
          },
        },
      });

      return dn;
    });

    return NextResponse.json({ debitNote: updated });
  } catch (error) {
    console.error("Debit note PATCH error:", error);
    return NextResponse.json(
      { error: "Failed to update debit note." },
      { status: 500 },
    );
  }
}
