import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTenantSession } from "@/lib/guard";
import { canViewFinancials } from "@/lib/access";
import { round2, round3 } from "@/lib/jobwork-math";

export async function GET() {
  const auth = await requireTenantSession();
  if (!auth.ok) return auth.response;

  const showFinancials = canViewFinancials(auth.session.user.role);

  try {
    const tenantId = auth.session.tenant.id;

    const [lots, openOutwardLines, debitNotes, recentChallans] =
      await Promise.all([
        prisma.materialLot.findMany({ where: { tenantId } }),
        prisma.challanLine.findMany({
          where: {
            tenantId,
            balanceQty: { gt: 0 },
            challan: { direction: "OUTWARD" },
          },
          include: {
            lot: {
              select: {
                lotCode: true,
                itemName: true,
                unit: true,
                unitValue: true,
              },
            },
            challan: {
              select: {
                id: true,
                challanNo: true,
                challanDate: true,
                party: { select: { name: true } },
              },
            },
          },
          orderBy: { challan: { challanDate: "asc" } },
        }),
        showFinancials
          ? prisma.debitNote.findMany({
              where: { tenantId },
              include: {
                party: { select: { name: true } },
                challan: { select: { challanNo: true } },
              },
              orderBy: { createdAt: "desc" },
            })
          : Promise.resolve([]),
        prisma.challan.findMany({
          where: { tenantId },
          include: {
            party: { select: { name: true } },
            _count: { select: { lines: true, debitNotes: true } },
          },
          orderBy: [{ challanDate: "desc" }, { createdAt: "desc" }],
          take: 10,
        }),
      ]);

    const now = Date.now();
    let inHouseValue = 0;
    let atJobWorkValue = 0;
    let totalWastageQty = 0;

    for (const lot of lots) {
      const rate = Number(lot.unitValue);
      inHouseValue += Number(lot.inHouseQty) * rate;
      atJobWorkValue += Number(lot.atJobWorkQty) * rate;
      totalWastageQty += Number(lot.wastageQty);
    }

    const openBalanceQty = openOutwardLines.reduce(
      (acc, l) => acc + Number(l.balanceQty),
      0,
    );

    const agingAlerts = openOutwardLines
      .map((line) => {
        const daysElapsed = Math.max(
          0,
          Math.floor(
            (now - new Date(line.challan.challanDate).getTime()) /
              (1000 * 60 * 60 * 24),
          ),
        );
        return {
          lineId: line.id,
          challanNo: line.challan.challanNo,
          partyName: line.challan.party.name,
          lotCode: line.lot.lotCode,
          itemName: line.lot.itemName,
          balanceQty: round3(Number(line.balanceQty)),
          unit: line.lot.unit,
          daysElapsed,
          daysRemaining180: 180 - daysElapsed,
          daysRemaining365: 365 - daysElapsed,
        };
      })
      .slice(0, 8);

    const issuedDebitAmount = debitNotes
      .filter((d) => d.status === "ISSUED")
      .reduce((acc, d) => acc + Number(d.deductionAmount), 0);

    return NextResponse.json({
      tenant: auth.session.tenant,
      user: auth.session.user,
      impersonatedBy: auth.session.impersonatedBy,
      canViewFinancials: showFinancials,
      kpis: {
        inHouseValue: showFinancials ? round2(inHouseValue) : 0,
        atJobWorkValue: showFinancials ? round2(atJobWorkValue) : 0,
        openBalanceQty: round3(openBalanceQty),
        totalWastageQty: round3(totalWastageQty),
        issuedDebitNotesCount: showFinancials
          ? debitNotes.filter((d) => d.status === "ISSUED").length
          : 0,
        issuedDebitAmount: showFinancials ? round2(issuedDebitAmount) : 0,
      },
      agingAlerts,
      debitNotes: showFinancials ? debitNotes : [],
      recentChallans: showFinancials
        ? recentChallans
        : recentChallans.map((c) => ({
            ...c,
            _count: { ...c._count, debitNotes: 0 },
          })),
    });
  } catch (error) {
    console.error("Dashboard GET error:", error);
    return NextResponse.json(
      { error: "Failed to load factory dashboard." },
      { status: 500 },
    );
  }
}
