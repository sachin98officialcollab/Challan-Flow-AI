"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, Lock, Mail, ShieldAlert } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("sachin98official@gmail.com");
  const [password, setPassword] = useState("demo-password");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || "Sign in failed");
      }
      const target = data?.redirectTo || "/app";
      router.push(target);
      router.refresh();
    } catch (err) {
      setError((err as Error)?.message || "Sign in failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] px-4 text-slate-100">
      <div className="glass-panel w-full max-w-md rounded-2xl p-7">
        <div className="mb-6 flex items-center justify-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-400 font-bold text-slate-950">
            CF
          </div>
          <span className="text-lg font-bold text-white">ChallanFlow AI</span>
        </div>

        <h1 className="text-xl font-bold text-white">Sign in to workspace</h1>
        <p className="mt-1 text-xs text-slate-400">
          Access your factory challan ledger, inventory &amp; ITC-04 reports.
        </p>

        <div className="mt-4 rounded-xl border border-teal-400/40 bg-teal-400/10 p-3 text-xs text-teal-200">
          <strong>Demo / Judges:</strong>{" "}
          <Link href="/gemma-demo" className="font-semibold underline">
            Open Gemma Demo
          </Link>{" "}
          or{" "}
          <Link href="/judge" className="font-semibold underline">
            Judge Workspace
          </Link>
        </div>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-400/40 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-200">
            <ShieldAlert className="h-4 w-4" />
            {error}
          </div>
        )}

        <form onSubmit={onSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Work Email
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-3 py-2.5">
              <Mail className="h-4 w-4 text-slate-400" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-transparent text-sm text-white outline-none"
                required
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Password
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-3 py-2.5">
              <Lock className="h-4 w-4 text-slate-400" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-transparent text-sm text-white outline-none"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-3 text-sm font-bold text-slate-950 transition hover:bg-amber-300 disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Sign In →
          </button>
        </form>

        <div className="mt-5 flex items-center justify-between text-xs text-slate-400">
          <Link href="/register" className="hover:text-slate-200">
            Register your factory
          </Link>
          <Link href="/gemma-demo" className="text-sky-300 hover:underline">
            Skip login → Gemma Demo
          </Link>
        </div>
      </div>
    </div>
  );
}
