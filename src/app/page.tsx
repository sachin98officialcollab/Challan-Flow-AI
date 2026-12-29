import Link from "next/link";
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  FileSpreadsheet,
  Layers,
  Scale,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { FeatureFlipText } from "@/components/ui/feature-flip-text";

const HERO_FEATURES = [
  "Job-Work Challans",
  "OCR Lot Capture",
  "Wastage Holds",
  "GST ITC-04 Sync",
] as const;

export default function LandingPage() {
  return (
    <div className="min-h-screen text-slate-100">
      {/* Navigation */}
      <header className="glass-panel sticky top-0 z-40 rounded-none border-x-0 border-t-0">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="glow-cyan flex h-9 w-9 items-center justify-center rounded-lg bg-sky-400 font-bold text-slate-950">
              CF
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-white">
                ChallanFlow
              </span>
              <span className="ml-1.5 rounded border border-sky-400/30 bg-sky-400/15 px-1.5 py-0.5 text-xs font-semibold text-sky-300">
                AI
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-8 text-sm text-slate-300 md:flex">
            <a href="#workflow" className="transition hover:text-white">
              Workflow
            </a>
            <a href="#features" className="transition hover:text-white">
              Capabilities
            </a>
            <a href="#compliance" className="transition hover:text-white">
              GST ITC-04
            </a>
            <Link href="/gemma-demo" className="transition text-sky-300 hover:text-white">
              Gemma Demo
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-lg px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="glow-cyan inline-flex items-center gap-1.5 rounded-lg bg-sky-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-300"
            >
              Start Factory Workspace
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-sky-400/15 via-indigo-500/10 to-transparent" />
        <div className="mx-auto max-w-7xl px-6 py-20 lg:py-28">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-400/10 px-3.5 py-1 text-xs font-medium text-sky-200 backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5 text-rose-300" />
                Built for Indian Textile, Engineering &amp; Packaging MSMEs
              </div>

              <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
                Zero leakage on{" "}
                <FeatureFlipText
                  items={HERO_FEATURES}
                  intervalMs={2600}
                  className="align-baseline"
                />{" "}
                &amp; processor wastage.
              </h1>

              <p className="mt-6 max-w-2xl text-lg leading-relaxed text-slate-300">
                Snap a photo of any handwritten or printed Delivery Challan. Gemma Vision extracts
                party, lot codes, HSN, and quantities in seconds—reconciling outward vs. inward returns, flagging excess
                process shrinkage, and generating GST ITC-04 registers.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  href="/register"
                  className="glow-cyan inline-flex items-center gap-2 rounded-xl bg-sky-400 px-6 py-3.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-300"
                >
                  Register Your Factory
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/login"
                  className="glass-panel inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold text-slate-100 transition hover:bg-white/10"
                >
                  Open Live Console
                </Link>
              </div>

              <div className="mt-10 grid grid-cols-3 gap-6 border-t border-white/10 pt-8">
                <div>
                  <p className="tabular-nums text-2xl font-bold text-white">
                    &lt; 4 sec
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    AI Challan OCR extraction
                  </p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-rose-300">Auto-Flag</p>
                  <p className="mt-1 text-xs text-slate-400">
                    Excess wastage &amp; Debit Notes
                  </p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-teal-300">Sec 143</p>
                  <p className="mt-1 text-xs text-slate-400">
                    ITC-04 &amp; 180-day aging alerts
                  </p>
                </div>
              </div>
            </div>

            {/* Live Preview Card */}
            <div className="lg:col-span-5">
              <div className="glass-panel rounded-2xl p-6">
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                      Inward Reconciliation Preview
                    </p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-white">
                      CH-IN-2026-0842 • Shree Krishna Dyeing
                    </p>
                  </div>
                  <span className="rounded-full border border-rose-400/35 bg-rose-500/15 px-2.5 py-1 text-xs font-semibold text-rose-300">
                    WASTAGE HOLD
                  </span>
                </div>

                <div className="mt-5 space-y-4 text-sm">
                  <div className="glass-table-shell rounded-xl p-4">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs text-sky-300">
                        LOT-GREY-4021 • Cotton Poplin 60x60
                      </span>
                      <span className="text-xs text-slate-400">HSN 5208</span>
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-lg border border-white/10 bg-white/[0.04] p-2">
                        <p className="text-[11px] text-slate-400">Outward</p>
                        <p className="tabular-nums mt-0.5 font-mono font-semibold text-white">
                          2,500.00 MTR
                        </p>
                      </div>
                      <div className="rounded-lg border border-white/10 bg-white/[0.04] p-2">
                        <p className="text-[11px] text-slate-400">Returned</p>
                        <p className="tabular-nums mt-0.5 font-mono font-semibold text-teal-300">
                          2,340.00 MTR
                        </p>
                      </div>
                      <div className="rounded-lg border border-rose-400/20 bg-rose-500/10 p-2">
                        <p className="text-[11px] text-slate-400">Shrinkage</p>
                        <p className="tabular-nums mt-0.5 font-mono font-semibold text-rose-300">
                          6.40% (Max 3%)
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="glow-coral-subtle flex items-center justify-between rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3">
                    <div>
                      <p className="text-xs font-medium text-rose-200">
                        Auto-Calculated Excess Recovery
                      </p>
                      <p className="text-xs text-slate-300">
                        85.00 MTR excess @ ₹142.00/MTR
                      </p>
                    </div>
                    <p className="tabular-nums font-mono text-base font-bold text-rose-200">
                      ₹12,070.00
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-1 text-xs text-slate-400">
                    <span className="flex items-center gap-1.5 text-teal-300">
                      <CheckCircle2 className="h-4 w-4" />
                      Gemma OCR Confidence: 98.4%
                    </span>
                    <span>Draft Debit Note Ready</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section id="features" className="mx-auto max-w-7xl px-6 py-20">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight text-white">
            Engineered for shop-floor reality
          </h2>
          <p className="mt-3 text-slate-400">
            Replace WhatsApp photo threads and manual Excel stock registers with
            an auditable, lot-level manufacturing ledger.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <div className="glass-panel rounded-2xl p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-400/15 text-sky-300">
              <Camera className="h-5 w-5" />
            </div>
            <h3 className="mt-5 text-base font-semibold text-white">
              Multimodal Challan OCR
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Upload crumpled carbon copies or mobile photos. Automatically
              extracts Challan No, GSTIN, E-Way Bill, vehicle number, and line
              items.
            </p>
          </div>

          <div className="glass-panel rounded-2xl p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-400/15 text-teal-300">
              <Layers className="h-5 w-5" />
            </div>
            <h3 className="mt-5 text-base font-semibold text-white">
              Lot-Level Stock Ledger
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Track exact quantities In-House vs. At Job-Work across dyeing,
              stitching, machining, or lamination stages with partial returns.
            </p>
          </div>

          <div className="glass-panel rounded-2xl p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-400/15 text-rose-300">
              <Scale className="h-5 w-5" />
            </div>
            <h3 className="mt-5 text-base font-semibold text-white">
              Wastage &amp; Debit Notes
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Enforce party-specific shrinkage tolerances. Any return above
              allowed wastage triggers a Wastage Hold and one-click Debit Note.
            </p>
          </div>

          <div id="compliance" className="glass-panel rounded-2xl p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-400/15 text-indigo-300">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <h3 className="mt-5 text-base font-semibold text-white">
              GST ITC-04 &amp; Aging
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Monitor open job-work lots approaching the 1-year / 3-year GST
              Section 143 deadline and export Table 4 / Table 5 ITC-04 CSVs.
            </p>
          </div>
        </div>
      </section>

      {/* Workflow Banner */}
      <section
        id="workflow"
        className="glass-panel rounded-none border-x-0 border-b-0 py-16"
      >
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-6 md:flex-row md:items-center">
          <div className="flex items-start gap-4">
            <ShieldCheck className="mt-1 h-7 w-7 shrink-0 text-sky-300" />
            <div>
              <h3 className="text-lg font-semibold text-white">
                Multi-Tenant Isolation &amp; Role-Based Floor Controls
              </h3>
              <p className="mt-1 text-sm text-slate-400">
                Separate permissions for Factory Admins, Gate/Floor
                Supervisors, and Chartered Accountants with immutable audit
                logs.
              </p>
            </div>
          </div>
          <Link
            href="/register"
            className="glow-cyan inline-flex shrink-0 items-center gap-2 rounded-xl bg-sky-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-300"
          >
            Create Factory Account
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
