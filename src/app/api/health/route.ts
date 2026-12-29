import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    ok: true,
    time: new Date().toISOString(),
    cfPages: process.env.CF_PAGES ?? null,
    hasDb: Boolean(process.env.DATABASE_URL),
    hasJwt: Boolean(process.env.JWT_SECRET),
    appOrigin: process.env.APP_ORIGIN ?? null,
    db: "demo-mode",
    gemma: "cached-or-ollama",
  });
}
