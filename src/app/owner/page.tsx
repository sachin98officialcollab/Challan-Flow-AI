"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Loader2,
  LogOut,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";

interface TenantItem {
  id: string;
  name: string;
  gstin: string | null;
  stateCode: string;
  city: string | null;
  industryType: string;
  planTier: "STARTER" | "GROWTH" | "ENTERPRISE";
  status: "PENDING" | "ACTIVE" | "SUSPENDED";
  createdAt: string;
  users: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    role: string;
    isActive: boolean;
  }[];
  _count: {
    parties: number;
    lots: number;
    challans: number;
    debitNotes: number;
  };
}

interface SummaryStats {
  totalTenants: number;
  pendingTenants: number;
  activeTenants: number;
  suspendedTenants: number;
  totalChallans: number;
  totalUsers: number;
}

interface AuditItem {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  createdAt: string;
  tenant: { name: string } | null;
}

export default function OwnerConsolePage() {
  const router = useRouter();
  const [summary, setSummary] = useState<SummaryStats | null>(null);
  const [tenants, setTenants] = useState<TenantItem[]>([]);
  const [logs, setLogs] = useState<AuditItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/owner/tenants");
      if (res.status === 401 || res.status === 403) {
        router.push("/login");
        return;
      }
      const data = await res.json();
      setSummary(data.summary);
      setTenants(data.tenants ?? []);
      setLogs(data.recentLogs ?? []);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function updateTenant(
    id: string,
    payload: { status?: string; planTier?: string },
  ) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/owner/tenants/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Update failed.");
        return;
      }
      showToast("Factory workspace updated.");
      await loadData();
    } finally {
      setBusyId(null);
    }
  }

  async function handleImpersonate(tenantId: string) {
    setBusyId(tenantId);
    try {
      const res = await fetch("/api/owner/impersonate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenantId }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Unable to enter workspace.");
        return;
      }
      router.push(data.redirectTo || "/app");
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const filteredTenants = tenants.filter((t) => {
    if (statusFilter !== "ALL" && t.status !== statusFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      t.name.toLowerCase().includes(q) ||
      (t.gstin && t.gstin.toLowerCase().includes(q)) ||
      (t.city && t.city.toLowerCase().includes(q)) ||
      t.users.some((u) => u.email.toLowerCase().includes(q))
    );
  });

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-[#090d16]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500 font-bold text-slate-950">
              CF
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-white">ChallanFlow AI</span>
                <span className="rounded border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                  Platform Owner
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Multi-Tenant Provisioning & Governance Console
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={loadData}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-300 transition hover:bg-slate-800"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-300 transition hover:bg-slate-800"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl border border-amber-500/40 bg-slate-900 px-4 py-3 text-sm font-medium text-amber-200 shadow-2xl">
          {toast}
        </div>
      )}

      <main className="mx-auto max-w-7xl space-y-8 px-6 py-8">
        {/* KPI Strip */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-medium uppercase">Total Factories</span>
              <Building2 className="h-4 w-4 text-amber-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">
              {summary?.totalTenants ?? "—"}
            </p>
          </div>

          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5">
            <div className="flex items-center justify-between text-amber-300">
              <span className="text-xs font-medium uppercase">Pending Approval</span>
              <Clock className="h-4 w-4" />
            </div>
            <p className="mt-2 text-2xl font-bold text-amber-400">
              {summary?.pendingTenants ?? "—"}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-medium uppercase">Active Tenants</span>
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-emerald-400">
              {summary?.activeTenants ?? "—"}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-medium uppercase">Tenant Users</span>
              <Users className="h-4 w-4 text-sky-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">
              {summary?.totalUsers ?? "—"}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-medium uppercase">Challans Processed</span>
              <FileText className="h-4 w-4 text-purple-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">
              {summary?.totalChallans ?? "—"}
            </p>
          </div>
        </div>

        {/* Filters & Tenant Table */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-800 p-6 md:flex-row md:items-center">
            <div>
              <h2 className="text-lg font-semibold text-white">
                Registered Manufacturing Tenants
              </h2>
              <p className="text-xs text-slate-400">
                Verify GSTIN details, activate onboarding requests, manage SaaS
                plans, or inspect workspaces.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search factory, GSTIN, email..."
                  className="rounded-xl border border-slate-700 bg-slate-950 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
              >
                <option value="ALL">All Statuses</option>
                <option value="PENDING">Pending Approval</option>
                <option value="ACTIVE">Active</option>
                <option value="SUSPENDED">Suspended</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-16 text-slate-400">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-amber-400" />
              Loading factory tenants...
            </div>
          ) : filteredTenants.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-400">
              No factory workspaces match the current filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase text-slate-400">
                  <tr>
                    <th className="px-6 py-3.5">Factory / GSTIN</th>
                    <th className="px-6 py-3.5">Admin Contact</th>
                    <th className="px-6 py-3.5">Usage</th>
                    <th className="px-6 py-3.5">Plan</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {filteredTenants.map((tenant) => {
                    const admin =
                      tenant.users.find((u) => u.role === "FACTORY_ADMIN") ??
                      tenant.users[0];
                    const isBusy = busyId === tenant.id;

                    return (
                      <tr key={tenant.id} className="hover:bg-slate-800/30">
                        <td className="px-6 py-4">
                          <p className="font-semibold text-white">{tenant.name}</p>
                          <p className="mt-0.5 font-mono text-xs text-slate-400">
                            {tenant.gstin || "Unregistered"} • State {tenant.stateCode}
                            {tenant.city ? ` (${tenant.city})` : ""}
                          </p>
                          <span className="mt-1 inline-block rounded bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                            {tenant.industryType}
                          </span>
                        </td>

                        <td className="px-6 py-4">
                          {admin ? (
                            <>
                              <p className="font-medium text-slate-200">
                                {admin.name}
                              </p>
                              <p className="text-xs text-slate-400">{admin.email}</p>
                              {admin.phone && (
                                <p className="text-xs text-slate-500">
                                  {admin.phone}
                                </p>
                              )}
                            </>
                          ) : (
                            <span className="text-xs text-slate-500">No user</span>
                          )}
                        </td>

                        <td className="px-6 py-4 text-xs text-slate-300">
                          <div>{tenant._count.challans} Challans</div>
                          <div className="text-slate-400">
                            {tenant._count.lots} Lots • {tenant._count.parties} Parties
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <select
                            disabled={isBusy}
                            value={tenant.planTier}
                            onChange={(e) =>
                              updateTenant(tenant.id, { planTier: e.target.value })
                            }
                            className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-slate-200 focus:border-amber-500 focus:outline-none"
                          >
                            <option value="STARTER">STARTER</option>
                            <option value="GROWTH">GROWTH</option>
                            <option value="ENTERPRISE">ENTERPRISE</option>
                          </select>
                        </td>

                        <td className="px-6 py-4">
                          {tenant.status === "ACTIVE" && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-300">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              ACTIVE
                            </span>
                          )}
                          {tenant.status === "PENDING" && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-1 text-xs font-medium text-amber-300">
                              <Clock className="h-3.5 w-3.5" />
                              PENDING
                            </span>
                          )}
                          {tenant.status === "SUSPENDED" && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/15 px-2.5 py-1 text-xs font-medium text-rose-300">
                              <ShieldAlert className="h-3.5 w-3.5" />
                              SUSPENDED
                            </span>
                          )}
                        </td>

                        <td className="px-6 py-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            {tenant.status !== "ACTIVE" && (
                              <button
                                disabled={isBusy}
                                onClick={() =>
                                  updateTenant(tenant.id, { status: "ACTIVE" })
                                }
                                className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
                              >
                                Approve
                              </button>
                            )}

                            {tenant.status === "ACTIVE" && (
                              <>
                                <button
                                  disabled={isBusy}
                                  onClick={() => handleImpersonate(tenant.id)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-400 disabled:opacity-50"
                                >
                                  Enter
                                  <ExternalLink className="h-3 w-3" />
                                </button>
                                <button
                                  disabled={isBusy}
                                  onClick={() =>
                                    updateTenant(tenant.id, {
                                      status: "SUSPENDED",
                                    })
                                  }
                                  className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                                >
                                  Suspend
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Recent Platform Audit Logs */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-amber-400" />
            <h2 className="text-base font-semibold text-white">
              Recent Platform Audit Trail
            </h2>
          </div>

          <div className="mt-4 divide-y divide-slate-800/80 text-xs">
            {logs.length === 0 ? (
              <p className="py-4 text-slate-400">No audit events recorded yet.</p>
            ) : (
              logs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-amber-300">
                      {log.action}
                    </span>
                    <span className="text-slate-300">
                      {log.tenant?.name ?? "Platform"} • {log.entityType}
                    </span>
                  </div>
                  <span className="text-slate-500">
                    {new Date(log.createdAt).toLocaleString("en-IN")}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
