import { NextRequest, NextResponse } from "next/server";
import { DEMO_LOTS } from "@/lib/demo-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ lots: DEMO_LOTS });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  return NextResponse.json({
    ok: true,
    lot: {
      id: `lot-${Date.now()}`,
      tenantId: "demo-tenant-1",
      lotCode: body.lotCode || `LOT-${Date.now()}`,
      code: body.lotCode || `LOT-${Date.now()}`,
      name: body.name || body.description || "New Material Lot",
      description: body.description || body.name || "New Material Lot",
      hsn: body.hsn || "5208",
      outwardQty: Number(body.outwardQty ?? body.qty ?? 100),
      returnedQty: 0,
      inwardQty: 0,
      qty: Number(body.outwardQty ?? body.qty ?? 100),
      quantity: Number(body.outwardQty ?? body.qty ?? 100),
      balanceQty: Number(body.outwardQty ?? body.qty ?? 100),
      unit: body.unit || "MTR",
      rate: Number(body.rate ?? 100),
      status: "AT_JOB_WORK",
      outwardDate: new Date().toISOString().slice(0, 10),
    },
  });
}
