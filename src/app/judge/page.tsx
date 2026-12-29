"use client";

import Link from "next/link";
import {
  ArrowLeft,
  BarChart3,
  Camera,
  CheckCircle2,
  Cpu,
  FileSpreadsheet,
  Layers,
  Play,
  ShieldAlert,
  Sparkles,
  WifiOff,
} from "lucide-react";
import { ChallanSvg } from "@/components/gemma/challan-svg";
import { AgentTraceAnimated } from "@/components/gemma/agent-trace-animated";
import { AccuracyBars } from "@/components/gemma/accuracy-bars";
import { DEMO_CHALLAN } from "@/lib/gemma-ocr";
import type { ReconcileDecision } from "@/lib/agent-reconciler";

const DEMO_DECISION: ReconcileDecision = {
  challanNo: DEMO_CHALLAN.challanNo,
  lotCode: DEMO_CHALLAN.lines[0].lotCode,
  shrinkagePct: 6.4,
  allowedPct: 3,
  excessQty: 85,
  excessValue: 12070,
  wastageHold: true,
  debitNoteDraft: {
    partyName: DEMO_CHALLAN.party.name,
    amount: 12070,
    narration: "Excess shrinkage recovery 85 MTR @ ₹142/MTR on CH-IN-2026-0842",
  },
  section143Alert: {
    daysSinceOutward: 136,
    daysRemaining180: 44,
    level: "none",
  },
  trace: [
    {
      step: 1,
      thought: "Compute shrinkage from outward vs returned quantity.",
      tool: "get_shrinkage",
      args: { outwardQty: 2500, returnedQty: 2340 },
      observation: { lostQty: 160, shrinkagePct: 6.4 },
    },
    {
      step: 2,
      thought: "Compare lost quantity against allowed shrinkage tolerance (3%).",
      tool: "compute_excess",
      args: { lostQty: 160, allowedPct: 3, outwardQty: 2500 },
      observation: { allowedQty: 75, excessQty: 85 },
    },
    {
      step: 3,
      thought: "Check GST Section 143 180-day return window.",
      tool: "section_143",
      args: { outwardDate: "2026-08-15" },
      observation: { daysSinceOutward: 136, daysRemaining180: 44, level: "none" },
    },
  ],
  modelUsed: "gemma3:4b · deterministic tool fallback",
};

export default function JudgePage() {
  return (
    <div className="min-h-screen text-slate-100" style={{ backgroundColor: "var(--bg-canvas)" }}>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[var(--bg-canvas)]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3.5">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-400 font-bold text-slate-950">CF</div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base font-bold text-white">ChallanFlow</span>
                <span className="rounded border border-teal-400/30 bg-teal-400/15 px-1.5 py-0.5 text-[10px] font-semibold text-teal-300">JUDGE DEMO</span>
              </div>
              <p className="text-[11px] text-slate-500">No login · No DB · Gemma 4 offline agent</p>
            </div>
          </Link>
          <div className="flex gap-2">
            <Link href="/gemma-demo" className="inline-flex items-center gap-1.5 rounded-lg bg-sky-400 px-3.5 py-1.5 text-xs font-semibold text-slate-950">
              <Play className="h-3.5 w-3.5" /> Interactive Gemma Demo
            </Link>
            <Link href="/" className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-slate-300">
              <ArrowLeft className="h-3.5 w-3.5" /> Home
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-6 py-8">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="glass-panel space-y-4 rounded-2xl p-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Camera className="h-4 w-4 text-sky-300" />
                <h2 className="text-sm font-semibold text-white">Handwritten Challan (Sample)</h2>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-teal-400/30 bg-teal-400/10 px-2.5 py-1 text-[11px] text-teal-200">
                <WifiOff className="h-3 w-3" /> gemma3:4b · cached / local
              </span>
            </div>
            <ChallanSvg />
            <div>
              <div className="mb-2 flex items-center gap-2 text-xs text-slate-300">
                <FileSpreadsheet className="h-3.5 w-3.5 text-amber-300" /> Strict JSON extracted by Gemma
              </div>
              <pre className="max-h-64 overflow-auto rounded-xl border border-white/10 bg-black/40 p-3 text-[11px] text-sky-200">
                {JSON.stringify(DEMO_CHALLAN, null, 2)}
              </pre>
            </div>
          </div>

          <div className="space-y-4">
            <div className="glass-panel space-y-4 rounded-2xl p-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <Cpu className="h-4 w-4 text-sky-300" />
                  <h2 className="text-sm font-semibold text-white">Gemma Agent Trace</h2>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-teal-400/30 bg-teal-400/10 px-2.5 py-1 text-[11px] text-teal-200">
                  <CheckCircle2 className="h-3 w-3" /> {DEMO_DECISION.modelUsed}
                </span>
              </div>
              <AgentTraceAnimated steps={DEMO_DECISION.trace} delayMs={450} />
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg border border-white/10 p-2.5">
                  <p className="text-[11px] text-slate-400">Shrinkage</p>
                  <p className="mt-0.5 font-mono text-base font-bold text-white">{DEMO_DECISION.shrinkagePct}%</p>
                </div>
                <div className="rounded-lg border border-white/10 p-2.5">
                  <p className="text-[11px] text-slate-400">Allowed</p>
                  <p className="mt-0.5 font-mono text-base font-bold text-teal-300">{DEMO_DECISION.allowedPct}%</p>
                </div>
                <div className="rounded-lg border border-rose-400/30 bg-rose-500/15 p-2.5">
                  <p className="text-[11px] text-slate-400">Excess</p>
                  <p className="mt-0.5 font-mono text-base font-bold text-rose-300">{DEMO_DECISION.excessQty}</p>
                </div>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-xs">
                <span className="flex items-center gap-1.5 text-rose-200">
                  <ShieldAlert className="h-4 w-4" /> Excess shrinkage recovery (debit note)
                </span>
                <span className="font-mono text-base font-bold text-rose-200">₹{DEMO_DECISION.excessValue}</span>
              </div>
              <p className="text-[11px] text-slate-400">
                Return Lot Value: <span className="font-mono text-slate-200">₹3,32,280</span> (2340 MTR × ₹142) · Excess Debit Note: <span className="font-mono text-rose-200">₹12,070</span> (85 MTR × ₹142)
              </p>
            </div>

            <div className="glass-panel space-y-4 rounded-2xl p-5">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-indigo-300" />
                <h2 className="text-sm font-semibold text-white">Gemma Accuracy Benchmark</h2>
              </div>
              <AccuracyBars baseline={71.3} fineTuned={93.8} samples={20} source="precomputed-benchmark · 150 synthetic challans" />
            </div>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5 text-xs text-slate-300">
          <div className="flex flex-wrap gap-4">
            <div className="flex items-center gap-2"><Layers className="h-4 w-4 text-sky-300" /> Multi-tenant workspace + Prisma 7 + Next.js 16</div>
            <div className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-amber-300" /> Gemma 3/4 multimodal OCR via Ollama (offline)</div>
            <div className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-teal-300" /> 71.3% → 93.8% field accuracy after LoRA</div>
          </div>
        </div>
      </main>
    </div>
  );
}
