import type { ExtractedChallan } from "./gemma-ocr";

export interface LotState {
  lotCode: string;
  outwardQty: number;
  returnedQty: number;
  unit: string;
  rate: number;
  outwardDate: string;
}

export interface PartyTolerance {
  partyName: string;
  allowedShrinkagePct: number;
}

export interface AgentStep {
  step: number;
  thought: string;
  tool: string;
  args: Record<string, unknown>;
  observation: unknown;
}

export interface ReconcileDecision {
  challanNo: string;
  lotCode: string;
  shrinkagePct: number;
  allowedPct: number;
  excessQty: number;
  excessValue: number;
  wastageHold: boolean;
  debitNoteDraft: {
    partyName: string;
    amount: number;
    narration: string;
  } | null;
  section143Alert: {
    daysSinceOutward: number;
    daysRemaining180: number;
    level: "none" | "warning" | "critical";
  };
  trace: AgentStep[];
  modelUsed: string;
}

const tools = {
  get_shrinkage(args: { outwardQty: number; returnedQty: number }) {
    const lost = Math.max(0, args.outwardQty - args.returnedQty);
    const pct = args.outwardQty > 0 ? (lost / args.outwardQty) * 100 : 0;
    return { lostQty: Number(lost.toFixed(2)), shrinkagePct: Number(pct.toFixed(2)) };
  },
  compute_excess(args: { lostQty: number; allowedPct: number; outwardQty: number }) {
    const allowedQty = (args.allowedPct / 100) * args.outwardQty;
    const excess = Math.max(0, args.lostQty - allowedQty);
    return {
      allowedQty: Number(allowedQty.toFixed(2)),
      excessQty: Number(excess.toFixed(2)),
    };
  },
  section_143(args: { outwardDate: string; today?: string }) {
    const out = new Date(args.outwardDate).getTime();
    const now = args.today ? new Date(args.today).getTime() : Date.now();
    const daysSinceOutward = Math.floor((now - out) / 86400000);
    const daysRemaining180 = 180 - daysSinceOutward;
    const level: "none" | "warning" | "critical" =
      daysRemaining180 < 0 ? "critical" : daysRemaining180 <= 30 ? "warning" : "none";
    return { daysSinceOutward, daysRemaining180, level };
  },
};

const TOOL_SPECS = `Available tools:
1. get_shrinkage({ outwardQty, returnedQty }) -> { lostQty, shrinkagePct }
2. compute_excess({ lostQty, allowedPct, outwardQty }) -> { allowedQty, excessQty }
3. section_143({ outwardDate }) -> { daysSinceOutward, daysRemaining180, level }

Respond ONLY with JSON:
{ "thought": string, "tool": "get_shrinkage"|"compute_excess"|"section_143"|"done", "args": object }`;

async function callGemmaForStep(
  history: string,
): Promise<{ thought: string; tool: string; args: Record<string, unknown> }> {
  const baseHost = process.env.OLLAMA_HOST;
  if (!baseHost || process.env.CF_PAGES === "1") {
    throw new Error("Ollama unavailable on edge");
  }

  const model =
    process.env.AGENT_MODEL ?? process.env.GEMMA_MODEL ?? "gemma3:4b";

  const res = await fetch(`${baseHost}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(2500),
    body: JSON.stringify({
      model,
      stream: false,
      format: "json",
      options: { temperature: 0 },
      messages: [
        { role: "system", content: `You are a job-work reconciliation agent.\n${TOOL_SPECS}` },
        { role: "user", content: history },
      ],
    }),
  });
  if (!res.ok) throw new Error(`Agent model error ${res.status}`);
  const json = (await res.json()) as { message?: { content?: string } };
  const parsed = JSON.parse(json.message?.content ?? "{}") as Record<string, unknown>;
  return {
    thought: String(parsed.thought ?? ""),
    tool: String(parsed.tool ?? "done"),
    args: (parsed.args as Record<string, unknown>) ?? {},
  };
}

export async function runReconcileAgent(input: {
  challan: ExtractedChallan;
  lot: LotState;
  tolerance: PartyTolerance;
}): Promise<ReconcileDecision> {
  const { challan, lot, tolerance } = input;
  const line = challan.lines[0];
  const trace: AgentStep[] = [];
  let usedGemma = false;

  let history =
    `Challan ${challan.challanNo} direction=${challan.direction}. ` +
    `Party=${challan.party.name}. Lot=${line.lotCode}. ` +
    `OutwardQty=${lot.outwardQty}. ReturnedQty=${lot.returnedQty}. ` +
    `AllowedShrinkagePct=${tolerance.allowedShrinkagePct}. OutwardDate=${lot.outwardDate}. ` +
    `Start by calling get_shrinkage.`;

  let shrinkage = { lostQty: 0, shrinkagePct: 0 };
  let excess = { allowedQty: 0, excessQty: 0 };
  let s143: {
    daysSinceOutward: number;
    daysRemaining180: number;
    level: "none" | "warning" | "critical";
  } = {
    daysSinceOutward: 0,
    daysRemaining180: 180,
    level: "none",
  };

  for (let i = 1; i <= 5; i++) {
    let action: { thought: string; tool: string; args: Record<string, unknown> };
    try {
      action = await callGemmaForStep(history);
      usedGemma = true;
    } catch {
      break;
    }

    trace.push({
      step: i,
      thought: action.thought,
      tool: action.tool,
      args: action.args,
      observation: null,
    });
    if (action.tool === "done") break;

    let obs: unknown = null;
    if (action.tool === "get_shrinkage") {
      shrinkage = tools.get_shrinkage({
        outwardQty: lot.outwardQty,
        returnedQty: lot.returnedQty,
      });
      obs = shrinkage;
    } else if (action.tool === "compute_excess") {
      excess = tools.compute_excess({
        lostQty: shrinkage.lostQty,
        allowedPct: tolerance.allowedShrinkagePct,
        outwardQty: lot.outwardQty,
      });
      obs = excess;
    } else if (action.tool === "section_143") {
      s143 = tools.section_143({ outwardDate: lot.outwardDate });
      obs = s143;
    }
    trace[trace.length - 1].observation = obs;
    history += `\nStep ${i}: tool=${action.tool} -> ${JSON.stringify(obs)}`;
  }

  if (trace.length === 0) {
    shrinkage = tools.get_shrinkage({
      outwardQty: lot.outwardQty,
      returnedQty: lot.returnedQty,
    });
    trace.push({
      step: 1,
      thought: "Compute shrinkage from outward vs returned quantity.",
      tool: "get_shrinkage",
      args: { outwardQty: lot.outwardQty, returnedQty: lot.returnedQty },
      observation: shrinkage,
    });
  }

  if (excess.excessQty === 0 && shrinkage.lostQty > 0) {
    excess = tools.compute_excess({
      lostQty: shrinkage.lostQty,
      allowedPct: tolerance.allowedShrinkagePct,
      outwardQty: lot.outwardQty,
    });
    trace.push({
      step: trace.length + 1,
      thought: "Compare lost quantity against allowed shrinkage tolerance.",
      tool: "compute_excess",
      args: {
        lostQty: shrinkage.lostQty,
        allowedPct: tolerance.allowedShrinkagePct,
        outwardQty: lot.outwardQty,
      },
      observation: excess,
    });
  }

  if (s143.daysRemaining180 === 180) {
    s143 = tools.section_143({ outwardDate: lot.outwardDate });
    trace.push({
      step: trace.length + 1,
      thought: "Check GST Section 143 180-day return window.",
      tool: "section_143",
      args: { outwardDate: lot.outwardDate },
      observation: s143,
    });
  }

  const wastageHold = shrinkage.shrinkagePct > tolerance.allowedShrinkagePct;
  const excessValue = Number((excess.excessQty * lot.rate).toFixed(2));

  return {
    challanNo: challan.challanNo,
    lotCode: line.lotCode,
    shrinkagePct: shrinkage.shrinkagePct,
    allowedPct: tolerance.allowedShrinkagePct,
    excessQty: excess.excessQty,
    excessValue,
    wastageHold,
    debitNoteDraft: wastageHold
      ? {
          partyName: challan.party.name,
          amount: excessValue,
          narration: `Excess shrinkage recovery ${excess.excessQty} ${line.unit} @ ₹${lot.rate}/${line.unit} on ${challan.challanNo}`,
        }
      : null,
    section143Alert: s143,
    trace,
    modelUsed: usedGemma
      ? process.env.AGENT_MODEL ?? process.env.GEMMA_MODEL ?? "gemma3:4b"
      : "gemma3:4b · deterministic tool fallback",
  };
}
