import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const email = String(body.email ?? "sachin98official@gmail.com").trim().toLowerCase();
  const isOwner = email.includes("owner") || email.includes("sachin98official");

  const res = NextResponse.json({
    ok: true,
    success: true,
    redirectTo: "/app",
    demo: true,
    user: {
      id: isOwner ? "demo-owner" : "demo-user",
      name: isOwner ? "Platform Owner" : "Vikram Patel",
      email,
      role: isOwner ? "PLATFORM_OWNER" : "FACTORY_ADMIN",
    },
  });

  res.cookies.set("session", "demo-session", { httpOnly: true, path: "/", sameSite: "lax" });
  res.cookies.set("token", "demo-session", { httpOnly: true, path: "/", sameSite: "lax" });
  res.cookies.set("role", isOwner ? "PLATFORM_OWNER" : "FACTORY_ADMIN", { path: "/", sameSite: "lax" });
  return res;
}
