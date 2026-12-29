import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTenantSession } from "@/lib/guard";
import { round2, round3 } from "@/lib/jobwork-math";

function escapeCsv(val: unknown): string {
  const s = String(val ?? "");
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function GET(request: Request) {
  const auth = await requireTenantSession(["FACTORY_ADMIN", "ACCOUNTANT"]);
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const format = (searchParams.get("format") ?? "json").toLowerCase();
    const now = Date.now();

    const lines = await prisma.challanLine.findMany({
      where: { tenantId: auth.session.tenant.id },
      include: {
        challan: {
          include: {
            party: {
              select: { name: true, gstin: true, processType: true },
            },
          },
        },
        lot: {
          select: {
            lotCode: true,
            itemName: true,
            hsnCode: true,
            unit: true,
            unitValue: true,
          },
        },
      },
      orderBy: { challan: { challanDate: "desc" } },
    });

    const rows = lines.map((line) => {
      const isOutward = line.challan.direction === "OUTWARD";
      const balanceQty = round3(Number(line.balanceQty));
      const daysElapsed = Math.max(
        0,
        Math.floor(
          (now - new Date(line.challan.challanDate).getTime()) /
            (1000 * 60 * 60 * 24),
        ),
      );
      const daysRemaining180 = 180 - daysElapsed;
      const daysRemaining365 = 365 - daysElapsed;

      let agingStatus = "CLOSED";
      if (isOutward && balanceQty > 0.001) {
        if (daysRemaining365 < 0) {
          agingStatus = "OVERDUE_365D";
        } else if (daysRemaining180 < 0) {
          agingStatus = "OVERDUE_180D";
        } else if (daysRemaining180 <= 30) {
          agingStatus = "WARNING_180D";
        } else {
          agingStatus = "WITHIN_180D";
        }
      }

      const taxableValue = round2(
        (isOutward ? Number(line.sentQty) : Number(line.receivedQty)) *
          Number(line.lot.unitValue),
      );

      return {
        table: isOutward ? "Table 4 (Sent)" : "Table 5 (Received)",
        challanNo: line.challan.challanNo,
        challanDate: new Date(line.challan.challanDate)
          .toISOString()
          .slice(0, 10),
        direction: line.challan.direction,
        jobWorkerName: line.challan.party.name,
        jobWorkerGstin: line.challan.party.gstin ?? "UNREGISTERED",
        lotCode: line.lot.lotCode,
        itemName: line.lot.itemName,
        hsnCode: line.lot.hsnCode ?? "",
        unit: line.lot.unit,
        sentQty: round3(Number(line.sentQty)),
        receivedQty: round3(Number(line.receivedQty)),
        wastageQty: round3(Number(line.wastageQty)),
        balanceQty,
        taxableValue,
        jobWorkRate: round2(Number(line.jobWorkRate)),
        gstRate: round2(Number(line.gstRate)),
        daysElapsed: isOutward && balanceQty > 0.001 ? daysElapsed : 0,
        daysRemaining180: isOutward && balanceQty > 0.001 ? daysRemaining180 : 0,
        agingStatus,
        status: line.challan.status,
      };
    });

    if (format === "csv") {
      const headers = [
        "ITC-04 Table",
        "Challan No",
        "Challan Date",
        "Direction",
        "Job Worker",
        "Job Worker GSTIN",
        "Lot Code",
        "Item Name",
        "HSN Code",
        "Unit",
        "Sent Qty",
        "Received Qty",
        "Wastage Qty",
        "Open Balance Qty",
        "Taxable Goods Value (INR)",
        "Job Work Rate",
        "GST %",
        "Days Elapsed",
        "Days Left (180d Sec 143)",
        "Section 143 Aging Status",
        "Challan Status",
      ];

      const csvBody = [
        headers.map(escapeCsv).join(","),
        ...rows.map((r) =>
          [
            r.table,
            r.challanNo,
            r.challanDate,
            r.direction,
            r.jobWorkerName,
            r.jobWorkerGstin,
            r.lotCode,
            r.itemName,
            r.hsnCode,
            r.unit,
            r.sentQty,
            r.receivedQty,
            r.wastageQty,
            r.balanceQty,
            r.taxableValue,
            r.jobWorkRate,
            r.gstRate,
            r.daysElapsed,
            r.daysRemaining180,
            r.agingStatus,
            r.status,
          ]
            .map(escapeCsv)
            .join(","),
        ),
      ].join("\n");

      return new NextResponse(csvBody, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="itc04-${auth.session.tenant.id}.csv"`,
        },
      });
    }

    return NextResponse.json({
      tenant: auth.session.tenant,
      totalRecords: rows.length,
      openItemsCount: rows.filter((r) => r.balanceQty > 0.001).length,
      overdue180Count: rows.filter(
        (r) =>
          r.agingStatus === "OVERDUE_180D" || r.agingStatus === "OVERDUE_365D",
      ).length,
      rows,
    });
  } catch (error) {
    console.error("ITC-04 export error:", error);
    return NextResponse.json(
      { error: "Failed to generate ITC-04 compliance report." },
      { status: 500 },
    );
  }
}
