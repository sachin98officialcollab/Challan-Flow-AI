import { NextResponse } from "next/server";
import { DEMO_CHALLANS } from "@/lib/demo-data";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  return NextResponse.json({ challans: DEMO_CHALLANS });
}
