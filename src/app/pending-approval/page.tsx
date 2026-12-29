"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Clock, LogOut, RefreshCw } from "lucide-react";

export default function PendingApprovalPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  async function handleCheckStatus() {
    setChecking(true);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (!res.ok) {
        router.push("/login");
        return;
      }
      const data = await res.json();
      const tenantStatus = data?.tenant?.status;

      if (tenantStatus === "ACTIVE") {
        router.push("/app");
        router.refresh();
        return;
      }
      if (tenantStatus === "SUSPENDED") {
        router.push("/suspended");
        return;
      }

      setStatusMessage(
        "Still pending verification. Ask the platform owner to approve your workspace, then check again."
      );
    } catch {
      setStatusMessage("Unable to check status right now. Please try again.");
    } finally {
      setChecking(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#090d16] px-6">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/80 p-8 text-center shadow-xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
          <Clock className="h-7 w-7" />
        </div>
        <h1 className="mt-5 text-2xl font-bold text-white">
          Workspace Under Verification
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
          Your factory registration has been received. Once the platform owner
          verifies your GSTIN and activates your tenant workspace, you will get
          full access to ChallanFlow AI.
        </p>

        {statusMessage && (
          <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-300">
            {statusMessage}
          </div>
        )}

        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <button
            onClick={handleCheckStatus}
            disabled={checking}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-400 disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${checking ? "animate-spin" : ""}`} />
            {checking ? "Checking..." : "Check Status"}
          </button>
          <button
            onClick={handleLogout}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
