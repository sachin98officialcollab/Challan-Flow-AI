import { NextResponse } from "next/server";
import { DEMO_DEBIT_NOTES } from "@/lib/demo-data";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  return NextResponse.json({ debitNotes: DEMO_DEBIT_NOTES });
}
