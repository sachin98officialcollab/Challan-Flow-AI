"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Cpu } from "lucide-react";
import type { AgentStep } from "@/lib/agent-reconciler";

interface Props {
  steps: AgentStep[];
  revealImmediately?: boolean;
  delayMs?: number;
}

export function AgentTraceAnimated({
  steps,
  revealImmediately = false,
  delayMs = 500,
}: Props) {
  const [revealed, setRevealed] = useState(revealImmediately ? steps.length : 0);

  useEffect(() => {
    if (revealImmediately) {
      setRevealed(steps.length);
      return;
    }
    setRevealed(0);
    const timers: number[] = [];
    steps.forEach((_, i) => {
      timers.push(
        window.setTimeout(() => setRevealed((r) => Math.max(r, i + 1)), i * delayMs + 150),
      );
    });
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [steps, revealImmediately, delayMs]);

  return (
    <ol className="space-y-2.5">
      {steps.map((s, i) => {
        const visible = i < revealed;
        return (
          <li
            key={s.step}
            className={`rounded-xl border border-white/10 bg-white/[0.03] p-3.5 transition-all duration-500 ${
              visible ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-mono text-[12px] text-sky-300">
                <Cpu className="h-3.5 w-3.5" />
                Step {s.step}: {s.tool}
              </div>
              <CheckCircle2 className="h-3.5 w-3.5 text-teal-400" />
            </div>
            <p className="mt-1 text-xs text-slate-300">{s.thought}</p>
            {s.observation !== null && s.observation !== undefined && (
              <pre className="mt-1.5 overflow-x-auto rounded-lg bg-black/30 p-2 text-[11px] text-slate-400">
                {JSON.stringify(s.observation)}
              </pre>
            )}
          </li>
        );
      })}
    </ol>
  );
}
