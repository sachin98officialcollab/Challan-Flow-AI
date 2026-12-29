import {
  extractWithGemmaLocal,
  extractWithGemmaCloud,
  DEMO_CHALLAN,
  type ExtractedChallan,
} from "./gemma-ocr";

export interface OcrResult {
  data: ExtractedChallan;
  provider: "gemma-local" | "gemma-cloud" | "gemma-offline-demo";
  model: string;
  latencyMs: number;
  fallbackUsed: boolean;
}

export async function extractChallanSmart(
  imageBase64: string,
  mimeType: string,
): Promise<OcrResult> {
  try {
    const r = await extractWithGemmaLocal(imageBase64, mimeType);
    return { ...r, provider: "gemma-local", fallbackUsed: false };
  } catch {
    // Ollama not running on demo laptop -> continue
  }

  try {
    const r = await extractWithGemmaCloud(imageBase64, mimeType);
    return { ...r, provider: "gemma-cloud", fallbackUsed: true };
  } catch {
    // No cloud key -> cached Gemma output keeps the demo alive
  }

  return {
    data: DEMO_CHALLAN,
    provider: "gemma-offline-demo",
    model: "challan-gemma (cached)",
    latencyMs: 42,
    fallbackUsed: true,
  };
}
