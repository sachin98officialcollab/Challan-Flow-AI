"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Camera,
  CheckCircle2,
  FileText,
  Layers,
  Search,
} from "lucide-react";
import type {
  ChallanItem,
  DashboardPayload,
  DebitNoteItem,
  LotItem,
  PartyItem,
} from "./types";
import { formatINR, formatQty } from "./types";
import type { WorkspaceSectionId } from "./navigation";

interface DashboardViewProps {
  dash: DashboardPayload;
  lots: LotItem[];
  challans: ChallanItem[];
  parties: PartyItem[];
  debitNotes: DebitNoteItem[];
  onNavigate: (section: WorkspaceSectionId) => void;
  onQuickCreate: (action: "OUTWARD" | "INWARD" | "SCANNER" | "LOT" | "PARTY") => void;
  onInspectChallan: (challan: ChallanItem) => void;
}

export function DashboardView({
  dash,
  lots,
  challans,
  parties,
  debitNotes,
  onNavigate,
  onQuickCreate,
  onInspectChallan,
}: DashboardViewProps) {
  const role = dash.user.role;
  const showFinancials = dash.canViewFinancials;

  const [challanFilter, setChallanFilter] = useState<
    "ALL" | "OUTWARD" | "INWARD" | "HOLD"
  >("ALL");
  const [tableQuery, setTableQuery] = useState("");

  const stats = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const todayOutward = challans.filter(
      (c) =>
        c.direction === "OUTWARD" &&
        new Date(c.challanDate).toISOString().slice(0, 10) === todayStr,
    );
    const todayInward = challans.filter(
      (c) =>
        c.direction === "INWARD" &&
        new Date(c.challanDate).toISOString().slice(0, 10) === todayStr,
    );
    const wastageHolds = challans.filter((c) => c.status === "WASTAGE_HOLD");
    const activeLots = lots.filter(
      (l) => Number(l.inHouseQty) > 0 || Number(l.atJobWorkQty) > 0,
    );
    const totalInHouseUnits = lots.reduce(
      (sum, l) => sum + Number(l.inHouseQty || 0),
      0,
    );
    const settledDebitAmount = debitNotes
      .filter((d) => d.status === "SETTLED")
      .reduce((sum, d) => sum + Number(d.deductionAmount || 0), 0);

    const totalJobWorkCharges = challans
      .filter((c) => c.direction === "INWARD")
      .reduce(
        (sum, c) =>
          sum +
          c.lines.reduce(
            (lSum, l) =>
              lSum + Number(l.receivedQty || 0) * Number(l.jobWorkRate || 0),
            0,
          ),
        0,
      );

    const overdue180 = dash.agingAlerts.filter((a) => a.daysRemaining180 < 0);
    const urgent180 = dash.agingAlerts.filter((a) => a.daysRemaining180 <= 30);

    return {
      todayOutwardCount: todayOutward.length,
      todayInwardCount: todayInward.length,
      wastageHolds,
      activeLotsCount: activeLots.length,
      totalInHouseUnits,
      settledDebitAmount,
      totalJobWorkCharges,
      overdue180,
      urgent180,
    };
  }, [challans, lots, debitNotes, dash.agingAlerts]);

  // Aggregate open job-work balance by processor
  const processorBalances = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        qty: number;
        lineCount: number;
        minDaysRemaining: number;
        unit: string;
      }
    >();
    for (const alert of dash.agingAlerts) {
      const prev = map.get(alert.partyName) ?? {
        name: alert.partyName,
        qty: 0,
        lineCount: 0,
        minDaysRemaining: alert.daysRemaining180,
        unit: alert.unit,
      };
      prev.qty += alert.balanceQty;
      prev.lineCount += 1;
      prev.minDaysRemaining = Math.min(
        prev.minDaysRemaining,
        alert.daysRemaining180,
      );
      map.set(alert.partyName, prev);
    }
    return Array.from(map.values()).sort((a, b) => b.qty - a.qty);
  }, [dash.agingAlerts]);

  const filteredChallans = useMemo(() => {
    const q = tableQuery.trim().toLowerCase();
    return challans.filter((c) => {
      if (challanFilter === "OUTWARD" && c.direction !== "OUTWARD") return false;
      if (challanFilter === "INWARD" && c.direction !== "INWARD") return false;
      if (challanFilter === "HOLD" && c.status !== "WASTAGE_HOLD") return false;
      if (!q) return true;
      return (
        c.challanNo.toLowerCase().includes(q) ||
        c.party.name.toLowerCase().includes(q) ||
        c.lines.some(
          (l) =>
            l.lot.lotCode.toLowerCase().includes(q) ||
            l.lot.itemName.toLowerCase().includes(q),
        )
      );
    });
  }, [challans, challanFilter, tableQuery]);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  }, []);

  const formattedToday = useMemo(
    () =>
      new Date().toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
    [],
  );

  const firstName = dash.user.name.split(" ")[0] || dash.user.name;
  const attentionCount =
    stats.wastageHolds.length + stats.overdue180.length;

  const kpiItems = useMemo(() => {
    if (role === "FLOOR_SUPERVISOR") {
      return [
        {
          label: "In-House Available Stock",
          value: `${formatQty(stats.totalInHouseUnits)} units`,
          sub: `${stats.activeLotsCount} active lots on shop floor`,
          tone: "default" as const,
        },
        {
          label: "At Job-Workers (Open)",
          value: `${formatQty(dash.kpis.openBalanceQty)} units`,
          sub: `${dash.agingAlerts.length} open outward lines`,
          tone: "warning" as const,
        },
        {
          label: "Today's Gate Movements",
          value: `${stats.todayOutwardCount} Out / ${stats.todayInwardCount} In`,
          sub: `${challans.length} total recorded challans`,
          tone: "default" as const,
        },
        {
          label: "Wastage Holds",
          value: String(stats.wastageHolds.length),
          sub:
            stats.wastageHolds.length > 0
              ? "Awaiting supervisor/admin review"
              : "All receipts within tolerance",
          tone: stats.wastageHolds.length > 0 ? ("danger" as const) : ("success" as const),
        },
      ];
    }

    if (role === "ACCOUNTANT" && showFinancials) {
      return [
        {
          label: "Outstanding Debit Notes",
          value: formatINR(dash.kpis.issuedDebitAmount),
          sub: `${dash.kpis.issuedDebitNotesCount} issued pending deduction`,
          tone: dash.kpis.issuedDebitNotesCount > 0 ? ("danger" as const) : ("default" as const),
        },
        {
          label: "Wastage Recovered",
          value: formatINR(stats.settledDebitAmount),
          sub: "Settled against processor bills",
          tone: "success" as const,
        },
        {
          label: "Job-Work Charges Billed",
          value: formatINR(stats.totalJobWorkCharges),
          sub: "Across verified inward receipts",
          tone: "default" as const,
        },
        {
          label: "Section 143 (≤30d Left)",
          value: String(stats.urgent180.length),
          sub: `${stats.overdue180.length} overdue past 180-day window`,
          tone: stats.urgent180.length > 0 ? ("warning" as const) : ("success" as const),
        },
      ];
    }

    return [
      {
        label: "In-House Inventory Value",
        value: showFinancials
          ? formatINR(dash.kpis.inHouseValue)
          : `${formatQty(stats.totalInHouseUnits)} units`,
        sub: `${formatQty(stats.totalInHouseUnits)} units across ${lots.length} lots`,
        tone: "default" as const,
      },
      {
        label: "Stock at Job-Workers",
        value: showFinancials
          ? formatINR(dash.kpis.atJobWorkValue)
          : `${formatQty(dash.kpis.openBalanceQty)} units`,
        sub: `${formatQty(dash.kpis.openBalanceQty)} units open across ${dash.agingAlerts.length} lines`,
        tone: "warning" as const,
      },
      {
        label: "Cumulative Wastage",
        value: `${formatQty(dash.kpis.totalWastageQty)} units`,
        sub: `${stats.wastageHolds.length} challan(s) on wastage hold`,
        tone: stats.wastageHolds.length > 0 ? ("danger" as const) : ("default" as const),
      },
      {
        label: "Open Debit Note Exposure",
        value: showFinancials
          ? formatINR(dash.kpis.issuedDebitAmount)
          : `${dash.kpis.issuedDebitNotesCount} open`,
        sub: `${dash.kpis.issuedDebitNotesCount} issued · ${stats.urgent180.length} ITC-04 alerts`,
        tone: dash.kpis.issuedDebitNotesCount > 0 ? ("danger" as const) : ("success" as const),
      },
    ];
  }, [role, showFinancials, stats, dash, lots.length, challans.length]);

  return (
    <div className="space-y-5">
      {/* Operational Header Bar */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-4 lg:flex-row lg:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-[12px] text-[var(--text-muted)]">
            <span>{dash.tenant.name}</span>
            <span>·</span>
            <span className="font-mono">{dash.tenant.industryType}</span>
            <span>·</span>
            <span>{formattedToday}</span>
            <span>·</span>
            {attentionCount > 0 ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-[var(--warning)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--warning)]" />
                {attentionCount} item{attentionCount > 1 ? "s" : ""} require attention
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-medium text-[var(--success)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--success)]" />
                Operations nominal
              </span>
            )}
          </div>
          <h1 className="mt-1 text-[22px] font-semibold tracking-tight text-[var(--text-primary)]">
            {greeting}, {firstName}
          </h1>
        </div>

        {/* Practical Operational Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onQuickCreate("OUTWARD")}
            className="inline-flex items-center gap-1.5 rounded-[6px] bg-[var(--accent)] px-3 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
            Create Outward Challan
          </button>
          <button
            type="button"
            onClick={() => onQuickCreate("INWARD")}
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
          >
            <ArrowDownLeft className="h-3.5 w-3.5 text-[var(--success)]" />
            Record Inward Challan
          </button>
          <button
            type="button"
            onClick={() => onQuickCreate("SCANNER")}
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
          >
            <Camera className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            Scan Document
          </button>
          <button
            type="button"
            onClick={() => onNavigate("lots")}
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            <Layers className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            View Inventory
          </button>
        </div>
      </div>

      {/* Compact Horizontal KPI Strip */}
      <div className="grid grid-cols-1 divide-y divide-[var(--border-subtle)] rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
        {kpiItems.map((kpi, idx) => (
          <div
            key={kpi.label}
            className={`px-4 py-3.5 ${
              idx >= 2 ? "sm:border-t sm:border-[var(--border-subtle)] lg:border-t-0" : ""
            } ${idx % 2 === 1 ? "sm:border-l sm:border-[var(--border-subtle)]" : ""}`}
          >
            <p className="text-[12px] font-medium text-[var(--text-muted)]">
              {kpi.label}
            </p>
            <p
              className={`mt-1 font-mono text-[20px] font-semibold tracking-tight tabular-nums ${
                kpi.tone === "danger"
                  ? "text-[var(--danger)]"
                  : kpi.tone === "warning"
                    ? "text-[var(--warning)]"
                    : kpi.tone === "success"
                      ? "text-[var(--success)]"
                      : "text-[var(--text-primary)]"
              }`}
            >
              {kpi.value}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
              {kpi.sub}
            </p>
          </div>
        ))}
      </div>

      {/* Asymmetric Primary Workspace: Left (8 cols) + Right (4 cols) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* LEFT / MAIN OPERATIONAL CONTENT */}
        <div className="space-y-5 lg:col-span-8">
          {/* Recent Challan Activity Table */}
          <section className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <div className="flex flex-col justify-between gap-2.5 border-b border-[var(--border-subtle)] px-4 py-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
                  Recent Challan Activity
                </h2>
                <p className="text-[12px] text-[var(--text-muted)]">
                  Select any row to inspect line quantities, wastage checks, and audit trail
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Inline Search */}
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    value={tableQuery}
                    onChange={(e) => setTableQuery(e.target.value)}
                    placeholder="Filter challan, party, lot..."
                    className="w-44 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-1 pl-8 pr-2.5 text-[12px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                {/* Segmented Filter */}
                <div className="inline-flex rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5 text-[11px]">
                  {(
                    [
                      { id: "ALL", label: "All" },
                      { id: "OUTWARD", label: "Outward" },
                      { id: "INWARD", label: "Inward" },
                      { id: "HOLD", label: "Holds" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setChallanFilter(tab.id)}
                      className={`rounded-[4px] px-2 py-0.5 font-medium transition-colors ${
                        challanFilter === tab.id
                          ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs"
                          : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {filteredChallans.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <FileText className="mx-auto h-5 w-5 text-[var(--text-muted)]" />
                <p className="mt-2 text-[13px] font-medium text-[var(--text-primary)]">
                  No matching challans found
                </p>
                <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                  {challans.length === 0
                    ? "Create an outward dispatch or scan a challan document to start."
                    : "Adjust your search query or direction filter."}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--text-muted)]">
                      <th className="py-2 pl-4 pr-3">Challan No</th>
                      <th className="px-3 py-2">Direction</th>
                      <th className="px-3 py-2">Job-Worker</th>
                      <th className="px-3 py-2">Material / Lot</th>
                      <th className="px-3 py-2 text-right">Qty</th>
                      <th className="px-3 py-2">Date</th>
                      <th className="py-2 pl-3 pr-4 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {filteredChallans.slice(0, 8).map((c) => {
                      const totalQty = c.lines.reduce(
                        (s, l) =>
                          s +
                          Number(
                            c.direction === "OUTWARD"
                              ? l.sentQty
                              : l.receivedQty,
                          ),
                        0,
                      );
                      const unit = c.lines[0]?.lot.unit ?? "";
                      return (
                        <tr
                          key={c.id}
                          onClick={() => onInspectChallan(c)}
                          className="cursor-pointer transition-colors hover:bg-[var(--bg-subtle)]/70"
                        >
                          <td className="whitespace-nowrap py-2.5 pl-4 pr-3 font-mono text-[12px] font-medium text-[var(--text-primary)]">
                            {c.challanNo}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 text-[12px]">
                            <span
                              className={`inline-flex items-center gap-1 font-medium ${
                                c.direction === "OUTWARD"
                                  ? "text-[var(--warning)]"
                                  : "text-[var(--success)]"
                              }`}
                            >
                              {c.direction === "OUTWARD" ? (
                                <ArrowUpRight className="h-3.5 w-3.5" />
                              ) : (
                                <ArrowDownLeft className="h-3.5 w-3.5" />
                              )}
                              {c.direction === "OUTWARD" ? "Outward" : "Inward"}
                            </span>
                          </td>
                          <td className="max-w-[180px] truncate px-3 py-2.5 text-[13px] font-medium text-[var(--text-primary)]">
                            {c.party.name}
                          </td>
                          <td className="max-w-[160px] truncate px-3 py-2.5 font-mono text-[12px] text-[var(--text-secondary)]">
                            {c.lines.map((l) => l.lot.lotCode).join(", ") || "—"}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-[12px] tabular-nums text-[var(--text-primary)]">
                            {formatQty(totalQty)} {unit}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[12px] text-[var(--text-muted)]">
                            {new Date(c.challanDate).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "2-digit",
                            })}
                          </td>
                          <td className="whitespace-nowrap py-2.5 pl-3 pr-4 text-right text-[12px]">
                            <span className="inline-flex items-center gap-1.5 font-medium">
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  c.status === "WASTAGE_HOLD"
                                    ? "bg-[var(--danger)]"
                                    : c.status === "DRAFT"
                                      ? "bg-[var(--text-muted)]"
                                      : "bg-[var(--success)]"
                                }`}
                              />
                              <span
                                className={
                                  c.status === "WASTAGE_HOLD"
                                    ? "text-[var(--danger)]"
                                    : c.status === "DRAFT"
                                      ? "text-[var(--text-muted)]"
                                      : "text-[var(--text-secondary)]"
                                }
                              >
                                {c.status === "WASTAGE_HOLD"
                                  ? "Wastage Hold"
                                  : c.status === "DRAFT"
                                    ? "Draft"
                                    : "Verified"}
                              </span>
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 text-[12px] text-[var(--text-muted)]">
              <span>
                Showing {Math.min(8, filteredChallans.length)} of{" "}
                {filteredChallans.length} challans
              </span>
              <button
                type="button"
                onClick={() => onNavigate("challans")}
                className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline"
              >
                Open Full Challan Register
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </section>

          {/* Open Job-Work Balances by Processor */}
          <section className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
              <div>
                <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
                  Open Job-Work Balances by Processor
                </h2>
                <p className="text-[12px] text-[var(--text-muted)]">
                  Unreturned material currently held across {parties.length} registered job-workers
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("workers")}
                className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--accent)] hover:underline"
              >
                Job Workers
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {processorBalances.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <CheckCircle2 className="mx-auto h-5 w-5 text-[var(--success)]" />
                <p className="mt-1.5 text-[13px] font-medium text-[var(--text-primary)]">
                  Zero unreturned balances
                </p>
                <p className="text-[12px] text-[var(--text-muted)]">
                  All dispatched lots have been reconciled and returned in-house.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--text-muted)]">
                      <th className="py-2 pl-4 pr-3">Processor</th>
                      <th className="px-3 py-2 text-right">Open Lines</th>
                      <th className="px-3 py-2 text-right">Unreturned Qty</th>
                      <th className="py-2 pl-3 pr-4 text-right">Sec 143 Window</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {processorBalances.slice(0, 6).map((item) => {
                      const isOverdue = item.minDaysRemaining < 0;
                      const isNear = item.minDaysRemaining <= 30;
                      return (
                        <tr
                          key={item.name}
                          onClick={() => onNavigate("workers")}
                          className="cursor-pointer transition-colors hover:bg-[var(--bg-subtle)]/70"
                        >
                          <td className="py-2.5 pl-4 pr-3 font-medium text-[var(--text-primary)]">
                            {item.name}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono text-[12px] tabular-nums text-[var(--text-secondary)]">
                            {item.lineCount}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono text-[12px] font-medium tabular-nums text-[var(--text-primary)]">
                            {formatQty(item.qty)} {item.unit}
                          </td>
                          <td className="py-2.5 pl-3 pr-4 text-right font-mono text-[12px] tabular-nums">
                            <span
                              className={
                                isOverdue
                                  ? "font-medium text-[var(--danger)]"
                                  : isNear
                                    ? "font-medium text-[var(--warning)]"
                                    : "text-[var(--success)]"
                              }
                            >
                              {isOverdue
                                ? `${Math.abs(item.minDaysRemaining)}d overdue`
                                : `${item.minDaysRemaining}d remaining`}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        {/* RIGHT / SECONDARY OPERATIONAL QUEUE */}
        <div className="space-y-5 lg:col-span-4">
          {/* Priority Actions & Compliance Deadlines */}
          <section className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
              <div>
                <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
                  Priority Actions &amp; Deadlines
                </h2>
                <p className="text-[12px] text-[var(--text-muted)]">
                  Wastage holds &amp; Section 143 180-day aging
                </p>
              </div>
              {showFinancials && (
                <button
                  type="button"
                  onClick={() => onNavigate("itc04")}
                  className="text-[12px] font-medium text-[var(--accent)] hover:underline"
                >
                  ITC-04
                </button>
              )}
            </div>

            <div className="divide-y divide-[var(--border-subtle)]">
              {stats.wastageHolds.slice(0, 3).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onInspectChallan(c)}
                  className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[var(--bg-subtle)]/70"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[var(--danger)]" />
                      <span className="font-mono text-[12px] font-semibold text-[var(--text-primary)]">
                        {c.challanNo}
                      </span>
                      <span className="text-[11px] font-medium text-[var(--danger)]">
                        · Wastage Hold
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[12px] text-[var(--text-muted)]">
                      {c.party.name} — Review excess shrinkage
                    </p>
                  </div>
                  <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                </button>
              ))}

              {dash.agingAlerts.slice(0, 5).map((alert) => {
                const isOverdue = alert.daysRemaining180 < 0;
                const isWarn = alert.daysRemaining180 <= 30;
                return (
                  <div
                    key={alert.lineId}
                    className="flex items-center justify-between gap-3 px-4 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[12px] font-medium text-[var(--text-primary)]">
                        <span className="font-mono">{alert.challanNo}</span> ·{" "}
                        {alert.partyName}
                      </p>
                      <p className="truncate font-mono text-[11px] text-[var(--text-muted)]">
                        {alert.lotCode} · {formatQty(alert.balanceQty)}{" "}
                        {alert.unit} open
                      </p>
                    </div>
                    <span
                      className={`shrink-0 font-mono text-[11px] font-medium tabular-nums ${
                        isOverdue
                          ? "text-[var(--danger)]"
                          : isWarn
                            ? "text-[var(--warning)]"
                            : "text-[var(--success)]"
                      }`}
                    >
                      {isOverdue
                        ? `${Math.abs(alert.daysRemaining180)}d overdue`
                        : `${alert.daysRemaining180}d left`}
                    </span>
                  </div>
                );
              })}

              {stats.wastageHolds.length === 0 &&
                dash.agingAlerts.length === 0 && (
                  <div className="px-4 py-8 text-center text-[12px] text-[var(--text-muted)]">
                    No pending wastage holds or approaching Section 143 deadlines.
                  </div>
                )}
            </div>
          </section>

          {/* Material Lots Stock Snapshot */}
          <section className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
              <div>
                <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
                  Material Lot Availability
                </h2>
                <p className="text-[12px] text-[var(--text-muted)]">
                  In-house vs. dispatched stock
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("lots")}
                className="text-[12px] font-medium text-[var(--accent)] hover:underline"
              >
                All Lots
              </button>
            </div>

            {lots.length === 0 ? (
              <div className="px-4 py-8 text-center text-[12px] text-[var(--text-muted)]">
                No material lots registered yet.
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {lots.slice(0, 5).map((lot) => (
                  <div
                    key={lot.id}
                    onClick={() => onNavigate("lots")}
                    className="flex cursor-pointer items-center justify-between gap-3 px-4 py-2.5 transition-colors hover:bg-[var(--bg-subtle)]/70"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[12px] font-medium text-[var(--text-primary)]">
                        {lot.itemName}
                      </p>
                      <p className="font-mono text-[11px] text-[var(--text-muted)]">
                        {lot.lotCode}
                      </p>
                    </div>
                    <div className="shrink-0 text-right font-mono text-[11px] tabular-nums">
                      <p className="font-medium text-[var(--text-primary)]">
                        {formatQty(lot.inHouseQty)} {lot.unit} in-house
                      </p>
                      <p className="text-[var(--text-muted)]">
                        {formatQty(lot.atJobWorkQty)} {lot.unit} out
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
