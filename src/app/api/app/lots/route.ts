import { NextResponse } from "next/server";
import { DEMO_LOTS } from "@/lib/demo-data";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  return NextResponse.json({ lots: DEMO_LOTS });
}
