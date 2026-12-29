import { GoogleGenerativeAI } from "@google/generative-ai";
import { getGeminiApiKey } from "./env";

export interface ExtractedChallanLine {
  itemName: string;
  lotCode: string | null;
  hsnCode: string | null;
  unit: "MTR" | "KG" | "PCS" | "ROLL";
  qty: number;
  rate: number;
}

export interface ExtractedChallanData {
  challanNo: string | null;
  challanDate: string | null;
  direction: "OUTWARD" | "INWARD" | null;
  partyName: string | null;
  partyGstin: string | null;
  vehicleNo: string | null;
  ewayBillNo: string | null;
  processStage: string | null;
  notes: string | null;
  confidence: number;
  lines: ExtractedChallanLine[];
}

const OCR_SYSTEM_PROMPT = `You are an expert Indian GST & Job-Work Delivery Challan OCR engine.
Extract structured data from the provided challan image or document.
Return ONLY valid JSON matching this exact schema (no markdown fences, no commentary):
{
  "challanNo": string | null,
  "challanDate": string | null,
  "direction": "OUTWARD" | "INWARD" | null,
  "partyName": string | null,
  "partyGstin": string | null,
  "vehicleNo": string | null,
  "ewayBillNo": string | null,
  "processStage": string | null,
  "notes": string | null,
  "confidence": number,
  "lines": [
    {
      "itemName": string,
      "lotCode": string | null,
      "hsnCode": string | null,
      "unit": "MTR" | "KG" | "PCS" | "ROLL",
      "qty": number,
      "rate": number
    }
  ]
}
Normalize units to MTR, KG, PCS, or ROLL (default MTR for fabric/meters, KG for weight/yarn/chemicals, PCS for pieces/garments/parts, ROLL for rolls). Use YYYY-MM-DD for challanDate when readable.`;

export async function extractChallanFromBase64(params: {
  base64Data: string;
  mimeType: string;
}): Promise<ExtractedChallanData> {
  const genAI = new GoogleGenerativeAI(getGeminiApiKey());
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
    systemInstruction: OCR_SYSTEM_PROMPT,
  });

  const cleanBase64 = params.base64Data.includes(",")
    ? params.base64Data.split(",")[1]
    : params.base64Data;

  const result = await model.generateContent([
    {
      inlineData: {
        data: cleanBase64,
        mimeType: params.mimeType || "image/jpeg",
      },
    },
    "Extract all challan header fields and line items accurately.",
  ]);

  const rawText = result.response.text().trim();
  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error("Gemini OCR did not return parseable JSON.");
  }

  const parsed = JSON.parse(jsonMatch[0]) as Partial<ExtractedChallanData>;

  const validUnits = new Set(["MTR", "KG", "PCS", "ROLL"]);
  const lines: ExtractedChallanLine[] = Array.isArray(parsed.lines)
    ? parsed.lines
        .map((line) => {
          const unitRaw = String(line.unit ?? "MTR").toUpperCase();
          const unit = (validUnits.has(unitRaw) ? unitRaw : "MTR") as
            | "MTR"
            | "KG"
            | "PCS"
            | "ROLL";
          const qty = Number(line.qty);
          const rate = Number(line.rate);
          return {
            itemName: String(line.itemName ?? "Material Item").trim(),
            lotCode: line.lotCode ? String(line.lotCode).trim() : null,
            hsnCode: line.hsnCode ? String(line.hsnCode).trim() : null,
            unit,
            qty: Number.isFinite(qty) && qty > 0 ? qty : 1,
            rate: Number.isFinite(rate) && rate >= 0 ? rate : 0,
          };
        })
        .filter((l) => l.itemName.length > 0)
    : [];

  const dirRaw = String(parsed.direction ?? "").toUpperCase();
  const direction =
    dirRaw === "OUTWARD" || dirRaw === "INWARD" ? dirRaw : null;

  const confNum = Number(parsed.confidence);
  const confidence =
    Number.isFinite(confNum) && confNum >= 0 && confNum <= 1
      ? confNum
      : Number.isFinite(confNum) && confNum > 1 && confNum <= 100
        ? confNum / 100
        : 0.85;

  return {
    challanNo: parsed.challanNo ? String(parsed.challanNo).trim() : null,
    challanDate: parsed.challanDate ? String(parsed.challanDate).trim() : null,
    direction,
    partyName: parsed.partyName ? String(parsed.partyName).trim() : null,
    partyGstin: parsed.partyGstin ? String(parsed.partyGstin).trim().toUpperCase() : null,
    vehicleNo: parsed.vehicleNo ? String(parsed.vehicleNo).trim().toUpperCase() : null,
    ewayBillNo: parsed.ewayBillNo ? String(parsed.ewayBillNo).trim() : null,
    processStage: parsed.processStage ? String(parsed.processStage).trim() : null,
    notes: parsed.notes ? String(parsed.notes).trim() : null,
    confidence,
    lines,
  };
}
