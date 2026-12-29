import { NextRequest, NextResponse } from "next/server";
import { extractChallanSmart } from "@/lib/ocr-router";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { imageBase64?: string; mimeType?: string };
    if (!body.imageBase64) {
      return NextResponse.json({ error: "imageBase64 required" }, { status: 400 });
    }
    const result = await extractChallanSmart(body.imageBase64, body.mimeType ?? "image/png");
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
