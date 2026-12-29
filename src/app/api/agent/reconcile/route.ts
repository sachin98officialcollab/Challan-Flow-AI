import { NextRequest, NextResponse } from "next/server";
import { runReconcileAgent, type LotState } from "@/lib/agent-reconciler";
import { parseExtractedChallan } from "@/lib/gemma-ocr";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      challan?: unknown;
      lotCode?: string;
      demoLot?: Partial<LotState>;
    };
    if (!body.challan) {
      return NextResponse.json({ error: "challan required" }, { status: 400 });
    }

    const challan = parseExtractedChallan(body.challan);
    const line = challan.lines[0];

    const lot: LotState = {
      lotCode: body.demoLot?.lotCode ?? body.lotCode ?? line.lotCode,
      outwardQty: Number(body.demoLot?.outwardQty ?? 2500),
      returnedQty: Number(body.demoLot?.returnedQty ?? 2340),
      unit: String(body.demoLot?.unit ?? line.unit ?? "MTR"),
      rate: Number(body.demoLot?.rate ?? line.rate ?? 142),
      outwardDate: String(body.demoLot?.outwardDate ?? "2026-08-15"),
    };

    const decision = await runReconcileAgent({
      challan,
      lot,
      tolerance: {
        partyName: challan.party.name,
        allowedShrinkagePct: Number(req.headers.get("x-demo-tolerance") ?? 3),
      },
    });

    return NextResponse.json(decision);
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
