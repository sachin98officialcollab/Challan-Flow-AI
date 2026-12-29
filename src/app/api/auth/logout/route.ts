import { NextResponse } from "next/server";
export const runtime = "nodejs";
export async function POST() {
  const res = NextResponse.json({ ok: true, redirectTo: "/login" });
  for (const name of ["session", "token", "auth_token", "cf_session"]) {
    res.cookies.set(name, "", { maxAge: 0, path: "/" });
  }
  return res;
}
