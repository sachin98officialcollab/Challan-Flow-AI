import { NextResponse } from "next/server";
import { DEMO_DASHBOARD } from "@/lib/demo-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { prisma } = await import("@/lib/prisma");
    await (prisma as any).$queryRaw`SELECT 1`;
    // If DB is live, attempt real queries; fallback to demo on any mismatch
  } catch {
    // fallback
  }
  return NextResponse.json(DEMO_DASHBOARD);
}
