"use client";

import { useEffect, useState } from "react";

interface Props {
  baseline: number;
  fineTuned: number;
  samples: number;
  source: string;
}

export function AccuracyBars({ baseline, fineTuned, samples, source }: Props) {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setShown(true), 80);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="text-slate-300">Base gemma3:4b · zero-shot</span>
          <span className="font-mono font-semibold text-amber-300">{baseline}%</span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-white/5">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-300 transition-all duration-1000 ease-out"
            style={{ width: shown ? `${baseline}%` : "0%" }}
          />
        </div>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="text-slate-300">
            challan-gemma · Gemma + LoRA (150 synthetic challans)
          </span>
          <span className="font-mono font-semibold text-teal-300">{fineTuned}%</span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-white/5">
          <div
            className="h-full rounded-full bg-gradient-to-r from-teal-500 to-emerald-300 transition-all duration-1000 ease-out"
            style={{ width: shown ? `${fineTuned}%` : "0%", transitionDelay: "150ms" }}
          />
        </div>
      </div>

      <p className="text-[11px] text-slate-500">
        {samples} samples · {source}
      </p>
    </div>
  );
}
