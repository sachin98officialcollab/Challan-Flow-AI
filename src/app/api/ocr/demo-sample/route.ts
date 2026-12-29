import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import { DEMO_CHALLAN } from "@/lib/gemma-ocr";

export const runtime = "nodejs";

export async function GET() {
  const imgPath = path.join(process.cwd(), "data", "eval", "img_0001.png");
  const labelPath = path.join(process.cwd(), "data", "eval", "label_0001.json");

  try {
    const img = await fs.readFile(imgPath);
    let label: unknown = DEMO_CHALLAN;
    try {
      label = JSON.parse(await fs.readFile(labelPath, "utf8"));
    } catch {
      // use DEMO_CHALLAN
    }
    return NextResponse.json({
      imageBase64: img.toString("base64"),
      mimeType: "image/png",
      label,
    });
  } catch {
    // 1x1 fallback PNG so page still loads if data/eval missing
    const tiny =
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
    return NextResponse.json({
      imageBase64: tiny,
      mimeType: "image/png",
      label: DEMO_CHALLAN,
    });
  }
}
