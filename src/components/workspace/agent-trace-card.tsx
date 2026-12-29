"use client";

import { CheckCircle2, Cpu, ShieldAlert, Sparkles, WifiOff } from "lucide-react";
import type { ReconcileDecision } from "@/lib/agent-reconciler";

export function AgentTraceCard({ decision }: { decision: ReconcileDecision }) {
  return (
    <div className="glass-panel space-y-4 rounded-2xl p-5">
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-sky-300" />
          <h3 className="text-sm font-semibold text-white">
            Gemma Agent Trace • {decision.challanNo}
          </h3>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-teal-400/30 bg-teal-400/10 px-2.5 py-1 text-[11px] font-medium text-teal-200">
          <WifiOff className="h-3 w-3" /> Offline • {decision.modelUsed}
        </span>
      </div>

      <ol className="space-y-2 text-xs">
        {decision.trace.map((s) => (
          <li key={s.step} className="rounded-lg border border-white/10 bg-white/[0.03] p-3">
            <div className="flex items-center gap-2 font-mono text-sky-300">
              <Cpu className="h-3.5 w-3.5" />
              Step {s.step}: {s.tool}
            </div>
            <p className="mt-1 text-slate-300">{s.thought}</p>
            {s.observation !== null && s.observation !== undefined && (
              <pre className="mt-1 overflow-x-auto text-[11px] text-slate-400">
                {JSON.stringify(s.observation)}
              </pre>
            )}
          </li>
        ))}
      </ol>

      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg border border-white/10 p-2">
          <p className="text-[11px] text-slate-400">Shrinkage</p>
          <p className="font-mono text-sm font-bold text-white">{decision.shrinkagePct}%</p>
        </div>
        <div className="rounded-lg border border-white/10 p-2">
          <p className="text-[11px] text-slate-400">Allowed</p>
          <p className="font-mono text-sm font-bold text-teal-300">{decision.allowedPct}%</p>
        </div>
        <div className="rounded-lg border border-rose-400/20 bg-rose-500/10 p-2">
          <p className="text-[11px] text-slate-400">Excess</p>
          <p className="font-mono text-sm font-bold text-rose-300">{decision.excessQty}</p>
        </div>
      </div>

      {decision.wastageHold && (
        <div className="flex items-center justify-between rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-xs">
          <span className="flex items-center gap-1.5 text-rose-200">
            <ShieldAlert className="h-4 w-4" /> Wastage Hold — Debit Note Ready
          </span>
          <span className="font-mono font-bold text-rose-200">₹{decision.excessValue}</span>
        </div>
      )}

      {decision.section143Alert.level !== "none" && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-2 text-xs text-amber-200">
          <CheckCircle2 className="h-4 w-4" />
          GST Sec 143: {decision.section143Alert.daysRemaining180}d remaining (180-day window)
        </div>
      )}
    </div>
  );
}
