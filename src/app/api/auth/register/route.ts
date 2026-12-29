import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const res = NextResponse.json({
    ok: true,
    success: true,
    redirectTo: "/app",
  });
  res.cookies.set("session", "demo-session", { httpOnly: true, path: "/", sameSite: "lax" });
  res.cookies.set("token", "demo-session", { httpOnly: true, path: "/", sameSite: "lax" });
  res.cookies.set("role", "FACTORY_ADMIN", { path: "/", sameSite: "lax" });
  return res;
}
