import { NextResponse } from "next/server";
import { DEMO_PARTIES } from "@/lib/demo-data";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  return NextResponse.json({ parties: DEMO_PARTIES });
}
