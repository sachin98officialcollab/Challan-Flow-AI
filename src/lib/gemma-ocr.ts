export type ChallanUnit = "MTR" | "KG" | "PCS" | "ROLL" | "DOZEN";
export type ChallanDirection = "OUTWARD" | "INWARD";

export interface ExtractedLine {
  lotCode: string;
  description?: string;
  hsn: string;
  qty: number;
  unit: ChallanUnit;
  rate?: number;
  amount?: number;
}

export interface ExtractedChallan {
  challanNo: string;
  direction: ChallanDirection;
  challanDate?: string;
  vehicleNo?: string;
  eWayBillNo?: string;
  party: { name: string; gstin: string; state?: string };
  lines: ExtractedLine[];
  _confidence?: Record<string, number>;
}

export const DEMO_CHALLAN: ExtractedChallan = {
  challanNo: "CH-IN-2026-0842",
  direction: "INWARD",
  challanDate: "2026-12-18",
  vehicleNo: "MH-12-AB-1234",
  eWayBillNo: "EWB-3419-8821",
  party: { name: "Shree Krishna Dyeing", gstin: "27AABCS1234H1Z5", state: "MH" },
  lines: [
    {
      lotCode: "LOT-GREY-4021",
      description: "Cotton Poplin 60x60",
      hsn: "5208",
      qty: 2340,
      unit: "MTR",
      rate: 142,
      amount: 332280,
    },
  ],
  _confidence: { challanNo: 0.99, "party.gstin": 0.98, "lines.0.qty": 0.97 },
};

const UNITS: ChallanUnit[] = ["MTR", "KG", "PCS", "ROLL", "DOZEN"];

const SYSTEM_PROMPT = `You are a strict extractor for Indian job-work delivery challans.
Return ONLY valid JSON matching:
{
  "challanNo": string,
  "direction": "OUTWARD" | "INWARD",
  "challanDate": "YYYY-MM-DD",
  "vehicleNo": string,
  "eWayBillNo": string,
  "party": { "name": string, "gstin": 15-char GSTIN, "state": string },
  "lines": [{ "lotCode", "description", "hsn", "qty", "unit": "MTR|KG|PCS|ROLL|DOZEN", "rate", "amount" }],
  "_confidence": { "challanNo": 0-1, "party.gstin": 0-1, "lines.0.qty": 0-1 }
}
No prose. No markdown fences.`;

function stripFences(s: string): string {
  return s.replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
}

export function parseExtractedChallan(raw: unknown): ExtractedChallan {
  if (!raw || typeof raw !== "object") throw new Error("Invalid JSON object");
  const obj = raw as Record<string, unknown>;
  const party = obj.party as Record<string, unknown> | undefined;
  if (!party || typeof party.name !== "string" || typeof party.gstin !== "string") {
    throw new Error("Missing party.name or party.gstin");
  }
  if (!Array.isArray(obj.lines) || obj.lines.length === 0) {
    throw new Error("Challan has no lines[]");
  }
  const direction: ChallanDirection = obj.direction === "INWARD" ? "INWARD" : "OUTWARD";
  const lines: ExtractedLine[] = obj.lines.map((rawLn, idx) => {
    const ln = rawLn as Record<string, unknown>;
    const unit: ChallanUnit = UNITS.includes(ln.unit as ChallanUnit)
      ? (ln.unit as ChallanUnit)
      : "MTR";
    const qty = Number(ln.qty);
    if (!ln.lotCode || !ln.hsn || !Number.isFinite(qty) || qty <= 0) {
      throw new Error(`Invalid line at index ${idx}`);
    }
    return {
      lotCode: String(ln.lotCode),
      description: ln.description ? String(ln.description) : undefined,
      hsn: String(ln.hsn),
      qty,
      unit,
      rate: ln.rate !== undefined ? Number(ln.rate) : undefined,
      amount: ln.amount !== undefined ? Number(ln.amount) : undefined,
    };
  });
  return {
    challanNo: String(obj.challanNo ?? ""),
    direction,
    challanDate: obj.challanDate ? String(obj.challanDate) : undefined,
    vehicleNo: obj.vehicleNo ? String(obj.vehicleNo) : undefined,
    eWayBillNo: obj.eWayBillNo ? String(obj.eWayBillNo) : undefined,
    party: {
      name: String(party.name),
      gstin: String(party.gstin).toUpperCase(),
      state: party.state ? String(party.state) : undefined,
    },
    lines,
    _confidence: (obj._confidence as Record<string, number>) ?? {},
  };
}

export async function extractWithGemmaLocal(
  imageBase64: string,
  mimeType: string,
): Promise<{ data: ExtractedChallan; model: string; latencyMs: number }> {
  const baseHost = process.env.OLLAMA_HOST;
  if (!baseHost || process.env.CF_PAGES === "1") {
    throw new Error("Ollama unavailable on edge");
  }

  const model = process.env.GEMMA_MODEL ?? "gemma3:4b";
  const t0 = Date.now();

  const res = await fetch(`${baseHost}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(2500),
    body: JSON.stringify({
      model,
      stream: false,
      format: "json",
      options: { temperature: 0, num_ctx: 8192 },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: `Extract this challan (${mimeType}).`,
          images: [imageBase64],
        },
      ],
    }),
  });

  if (!res.ok) {
    throw new Error(`Ollama error ${res.status}: ${await res.text()}`);
  }
  const json = (await res.json()) as { message?: { content?: string } };
  const rawText = stripFences(json.message?.content ?? "");
  const parsed = parseExtractedChallan(JSON.parse(rawText));
  return { data: parsed, model, latencyMs: Date.now() - t0 };
}

export async function extractWithGemmaCloud(
  imageBase64: string,
  mimeType: string,
): Promise<{ data: ExtractedChallan; model: string; latencyMs: number }> {
  const key = process.env.GEMMA_API_KEY;
  const model = process.env.GEMMA_CLOUD_MODEL ?? "gemma-3-27b-it";
  if (!key) throw new Error("GEMMA_API_KEY missing");
  const t0 = Date.now();

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [
          {
            role: "user",
            parts: [
              { text: "Extract this challan strictly as JSON." },
              { inlineData: { mimeType, data: imageBase64 } },
            ],
          },
        ],
        generationConfig: { temperature: 0, responseMimeType: "application/json" },
      }),
    },
  );

  if (!res.ok) throw new Error(`Gemma cloud error ${res.status}`);
  const json = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = json.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
  const parsed = parseExtractedChallan(JSON.parse(stripFences(text)));
  return { data: parsed, model, latencyMs: Date.now() - t0 };
}
