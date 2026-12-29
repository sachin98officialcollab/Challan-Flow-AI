"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { Loader2, Lock, Mail } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("sachin98official@gmail.com");
  const [password, setPassword] = useState("demo-password");
  const [loading, setLoading] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
    } catch {
      // ignore
    }
    window.location.assign("/app");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#080d1a] px-4 text-slate-100">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#101727] p-7 shadow-2xl">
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

        <form onSubmit={submit} className="mt-6 space-y-4">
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
          <Link href="/gemma-demo" className="text-sky-300 hover:underline">
            Gemma Demo
          </Link>
          <Link href="/judge" className="text-sky-300 hover:underline">
            Judge Workspace
          </Link>
          <Link href="/register" className="hover:text-slate-200">
            Register
          </Link>
        </div>
      </div>
    </div>
  );
}
