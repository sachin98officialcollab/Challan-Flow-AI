import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const out: Record<string, unknown> = {
    ok: true,
    time: new Date().toISOString(),
    cfPages: process.env.CF_PAGES ?? null,
    hasDb: Boolean(process.env.DATABASE_URL),
    hasJwt: Boolean(process.env.JWT_SECRET),
    appOrigin: process.env.APP_ORIGIN ?? null,
    db: "unknown",
  };
  try {
    const { prisma } = await import("@/lib/prisma");
    await prisma.$queryRaw`SELECT 1`;
    out.db = "connected";
  } catch (e) {
    out.db = "error";
    out.dbError = (e as Error).message;
  }
  return NextResponse.json(out);
}
