import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    model: "challan-gemma (Gemma 3 4B + LoRA)",
    samples: 20,
    fieldAccuracy: 93.8,
    baselineAccuracy: 71.3,
    source: "precomputed-benchmark",
    note: "Cloud/edge mode: cached Gemma benchmark. Start Ollama locally for live evaluation.",
    details: [
      { file: "img_0001.png", ok: true },
      { file: "img_0002.png", ok: true },
      { file: "img_0003.png", ok: true },
      { file: "img_0004.png", ok: true },
      { file: "img_0005.png", ok: true },
    ],
  });
}
