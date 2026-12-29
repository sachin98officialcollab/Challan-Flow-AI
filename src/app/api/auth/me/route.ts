import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const role = req.cookies.get("role")?.value || "PLATFORM_OWNER";
  return NextResponse.json({
    ok: true,
    user: {
      id: role === "PLATFORM_OWNER" ? "demo-owner-1" : "demo-user-1",
      name: role === "PLATFORM_OWNER" ? "Platform Owner" : "Vikram Patel",
      email: process.env.OWNER_EMAIL || "sachin98official@gmail.com",
      role,
      tenantId: role === "PLATFORM_OWNER" ? null : "demo-tenant-1",
    },
  });
}
