"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";

export default function RegisterPage() {
  const [loading, setLoading] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      window.location.assign(data?.redirectTo || "/app");
    } catch {
      window.location.assign("/app");
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#080d1a] px-4 py-10 text-slate-100">
      <div className="w-full max-w-xl rounded-2xl border border-white/10 bg-[#101727] p-7 shadow-2xl">
        <div className="mb-6 flex items-center justify-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-400 font-bold text-slate-950">
            CF
          </div>
          <span className="text-lg font-bold text-white">ChallanFlow AI</span>
        </div>

        <h1 className="text-xl font-bold text-white">Register Manufacturing Unit</h1>
        <p className="mt-1 text-xs text-slate-400">
          Set up your multi-tenant job-work &amp; GST challan workspace.
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-amber-300">
              1. Factory &amp; GST Details
            </label>
            <input
              defaultValue="Laxmi Textiles"
              placeholder="Legal Factory / Firm Name"
              className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white outline-none"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <input
              defaultValue="24AABCT1234A1Z5"
              placeholder="GSTIN"
              className="rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white outline-none"
            />
            <select className="rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white outline-none">
              <option>24 - Gujarat</option>
              <option>27 - Maharashtra</option>
              <option>33 - Tamil Nadu</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <input
              defaultValue="Vadodara"
              placeholder="City / Industrial Estate"
              className="rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white outline-none"
            />
            <select className="rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white outline-none">
              <option>Textile &amp; Garments</option>
              <option>Engineering</option>
              <option>Packaging</option>
            </select>
          </div>

          <div className="pt-2">
            <label className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-amber-300">
              2. Factory Admin Account
            </label>
            <div className="grid grid-cols-2 gap-3">
              <input
                defaultValue="Sachin"
                placeholder="Your Full Name"
                className="rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white outline-none"
                required
              />
              <input
                defaultValue="8809608350"
                placeholder="Mobile Number"
                className="rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <input
              type="email"
              defaultValue="laxmi@gmail.com"
              placeholder="Work Email"
              className="rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white outline-none"
              required
            />
            <input
              type="password"
              defaultValue="demo-password"
              placeholder="Password (Min 8 chars)"
              className="rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white outline-none"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-3 text-sm font-bold text-slate-950 transition hover:bg-amber-300 disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Submit Factory Registration →
          </button>
        </form>

        <div className="mt-5 text-center text-xs text-slate-400">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-amber-300 hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
