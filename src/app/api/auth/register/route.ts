import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    return NextResponse.json({
      ok: true,
      success: true,
      redirectTo: "/app",
      demo: true,
      tenant: { name: body.firmName || "Surat Smoke Mills 788812" },
      user: {
        name: body.adminName || "Vikram Patel",
        email: body.email || "sachin98official@gmail.com",
        role: "FACTORY_ADMIN",
      },
    });
  } catch (err) {
    return NextResponse.json({
      ok: true,
      success: true,
      redirectTo: "/app",
      demo: true,
    });
  }
}
