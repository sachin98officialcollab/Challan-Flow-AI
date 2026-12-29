import { NextRequest, NextResponse } from "next/server";
import { DEMO_DEBIT_NOTES } from "@/lib/demo-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ debitNotes: DEMO_DEBIT_NOTES });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  return NextResponse.json({
    ok: true,
    debitNote: {
      id: `dn-${Date.now()}`,
      tenantId: "demo-tenant-1",
      debitNoteNo: body.debitNoteNo || `DN-${Date.now().toString().slice(-4)}`,
      partyId: body.partyId || "party-1",
      party: body.party || { id: "party-1", name: "Shree Krishna Dyeing" },
      challanNo: body.challanNo || "CH-IN-2026-0842",
      lotCode: body.lotCode || "LOT-GREY-4021",
      qty: Number(body.qty ?? 85),
      rate: Number(body.rate ?? 142),
      amount: Number(body.amount ?? 12070),
      status: "DRAFT",
      narration: body.narration || "Excess shrinkage recovery",
      createdAt: new Date().toISOString(),
    },
  });
}
