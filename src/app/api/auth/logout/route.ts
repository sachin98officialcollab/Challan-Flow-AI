import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST() {
  const res = NextResponse.json({ ok: true, redirectTo: "/login" });
  res.cookies.set("session", "", { maxAge: 0, path: "/" });
  res.cookies.set("token", "", { maxAge: 0, path: "/" });
  res.cookies.set("role", "", { maxAge: 0, path: "/" });
  return res;
}
