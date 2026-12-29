import { NextRequest, NextResponse } from "next/server";
import { DEMO_CHALLANS } from "@/lib/demo-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ challans: DEMO_CHALLANS });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  return NextResponse.json({
    ok: true,
    challan: {
      id: `challan-${Date.now()}`,
      tenantId: "demo-tenant-1",
      challanNo: body.challanNo || `CH-${Date.now().toString().slice(-4)}`,
      direction: body.direction || "INWARD",
      status: "OPEN",
      challanDate: body.challanDate || new Date().toISOString().slice(0, 10),
      vehicleNo: body.vehicleNo || "",
      eWayBillNo: body.eWayBillNo || "",
      party: body.party || { id: "party-1", name: "Shree Krishna Dyeing", gstin: "27AABCS1234H1Z5" },
      lines: body.lines || [],
      totalQty: Number(body.totalQty ?? 0),
      totalAmount: Number(body.totalAmount ?? 0),
      createdAt: new Date().toISOString(),
    },
  });
}
