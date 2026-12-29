import Link from "next/link";
import { ArrowRight, Camera, CheckCircle2, Cpu, FileSpreadsheet, ShieldAlert, Sparkles, WifiOff } from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-slate-100">
      <header className="border-b border-white/10 bg-[var(--bg-canvas)]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-400 font-bold text-slate-950">
              CF
            </div>
            <div>
              <span className="text-base font-bold text-white">ChallanFlow</span>
              <span className="ml-1.5 rounded border border-sky-400/30 bg-sky-400/15 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300">
                GEMMA
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/judge"
              className="rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/5"
            >
              Judge Workspace
            </Link>
            <Link
              href="/login"
              className="rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/5"
            >
              Sign In
            </Link>
            <Link
              href="/gemma-demo"
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-400 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-300"
            >
              <Sparkles className="h-3.5 w-3.5" /> Gemma Demo
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-16">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-400/10 px-3 py-1 text-xs font-medium text-teal-200">
              <Sparkles className="h-3.5 w-3.5" /> Gemma 4 Hackathon · Offline Shop-Floor Agent
            </div>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
              Offline Gemma-powered challan &amp; wastage agent for Indian job-work MSMEs
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-300">
              Photograph a handwritten delivery challan → Gemma extracts strict JSON → an agent loop
              reconciles shrinkage against contracted tolerance, flags wastage holds, drafts debit notes,
              and alerts on GST Section 143 180-day deadlines. Runs offline via Ollama.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/gemma-demo"
                className="inline-flex items-center gap-2 rounded-xl bg-sky-400 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-sky-300"
              >
                Run Interactive Gemma Demo <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/app"
                className="glass-panel inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white hover:bg-white/10"
              >
                Open Workspace
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-slate-300 hover:bg-white/5"
              >
                Sign In
              </Link>
            </div>
            <div className="mt-8 grid grid-cols-3 gap-4 text-xs">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <div className="font-mono text-lg font-bold text-teal-300">93.8%</div>
                <div className="text-slate-400">Gemma + LoRA field accuracy</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <div className="font-mono text-lg font-bold text-rose-300">₹12,070</div>
                <div className="text-slate-400">Auto excess debit note</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <div className="font-mono text-lg font-bold text-sky-300">Offline</div>
                <div className="text-slate-400">Ollama · no cloud needed</div>
              </div>
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Cpu className="h-4 w-4 text-sky-300" /> Gemma Agent Trace Preview
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-teal-400/30 bg-teal-400/10 px-2 py-0.5 text-[11px] text-teal-200">
                <WifiOff className="h-3 w-3" /> Offline
              </span>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <div className="font-mono text-sky-300">Step 1: get_shrinkage</div>
                <div className="mt-1 text-slate-300">Outward 2500 MTR → Returned 2340 MTR = 6.4% shrinkage</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <div className="font-mono text-sky-300">Step 2: compute_excess</div>
                <div className="mt-1 text-slate-300">Allowed 3% (75 MTR) → Excess 85 MTR × ₹142 = ₹12,070</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <div className="font-mono text-sky-300">Step 3: section_143</div>
                <div className="mt-1 text-slate-300">180-day GST window: 44 days remaining</div>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-2.5">
                <span className="flex items-center gap-1.5 text-rose-200">
                  <ShieldAlert className="h-4 w-4" /> Wastage Hold — Debit Note Ready
                </span>
                <span className="font-mono font-bold text-rose-200">₹12,070</span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
