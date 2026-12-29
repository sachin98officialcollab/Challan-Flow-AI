import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    ollama: false,
    models: [],
    defaultModel: process.env.GEMMA_MODEL ?? "gemma3:4b",
    gemmaReady: false,
  });
}
