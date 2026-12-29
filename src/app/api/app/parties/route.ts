import { NextRequest, NextResponse } from "next/server";
import { DEMO_PARTIES } from "@/lib/demo-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ parties: DEMO_PARTIES });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  return NextResponse.json({
    ok: true,
    party: {
      id: `party-${Date.now()}`,
      tenantId: "demo-tenant-1",
      name: body.name || "New Party",
      gstin: body.gstin || "27AABCS1234H1Z5",
      state: body.state || "MH",
      allowedShrinkagePct: Number(body.allowedShrinkagePct ?? 3),
      tolerancePct: Number(body.allowedShrinkagePct ?? 3),
      isActive: true,
      status: "ACTIVE",
    },
  });
}
