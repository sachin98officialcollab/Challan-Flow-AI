"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Download,
  FileCheck2,
  FileJson,
  Info,
  Loader2,
  ReceiptIndianRupee,
  RotateCcw,
  Scale,
} from "lucide-react";
import type { ChallanItem, DebitNoteItem, Itc04Row } from "./types";
import { formatINR, formatQty } from "./types";

interface FinanceViewProps {
  mode: "debit-notes" | "charges" | "financial-reports";
  debitNotes: DebitNoteItem[];
  challans: ChallanItem[];
  onInspectChallan: (challan: ChallanItem) => void;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function FinanceView({
  mode,
  debitNotes,
  challans,
  onInspectChallan,
  onRefresh,
  onToast,
}: FinanceViewProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmNote, setConfirmNote] = useState<{
    note: DebitNoteItem;
    nextStatus: "SETTLED" | "ISSUED";
  } | null>(null);

  const wastageLines = useMemo(() => {
    return challans
      .filter((c) => c.direction === "INWARD")
      .flatMap((c) =>
        c.lines.map((line) => ({
          challan: c,
          line,
        })),
      );
  }, [challans]);

  const inwardCharges = useMemo(() => {
    return challans
      .filter((c) => c.direction === "INWARD")
      .flatMap((c) =>
        c.lines.map((line) => {
          const base =
            Number(line.receivedQty || 0) * Number(line.jobWorkRate || 0);
          const gst = (base * Number(line.gstRate || 0)) / 100;
          return {
            id: line.id,
            challanNo: c.challanNo,
            challanDate: c.challanDate,
            partyName: c.party.name,
            lotCode: line.lot.lotCode,
            receivedQty: Number(line.receivedQty || 0),
            unit: line.lot.unit,
            rate: Number(line.jobWorkRate || 0),
            gstRate: Number(line.gstRate || 0),
            base,
            gst,
            total: base + gst,
          };
        }),
      );
  }, [challans]);

  async function handleConfirmStatusChange() {
    if (!confirmNote) return;
    setBusyId(confirmNote.note.id);
    try {
      const res = await fetch("/api/app/debit-notes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: confirmNote.note.id,
          status: confirmNote.nextStatus,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error ?? "Failed to update debit note.");
        return;
      }
      onToast(
        `Debit note ${confirmNote.note.debitNoteNo} marked as ${confirmNote.nextStatus}.`,
      );
      setConfirmNote(null);
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="border-b border-[var(--border-subtle)] pb-4">
        <h1 className="text-[22px] font-semibold tracking-tight text-[var(--text-primary)]">
          {mode === "charges"
            ? "Job-Work Charges"
            : mode === "financial-reports"
              ? "Financial Reports"
              : "Debit Notes"}
        </h1>
        <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">
          Contracted vs. actual shrinkage audits, excess wastage deductions, and processor bill settlement
        </p>
      </div>

      {/* WASTAGE COMPARISON + DEBIT NOTES */}
      {mode === "debit-notes" && (
        <div className="space-y-5">
          <section className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-2.5">
              <Scale className="h-4 w-4 text-[var(--accent)]" />
              <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
                Contracted vs. Actual Wastage Audit
              </h2>
            </div>

            {wastageLines.length === 0 ? (
              <p className="py-6 text-center text-[12px] text-[var(--text-muted)]">
                No inward return lines recorded yet.
              </p>
            ) : (
              <div className="mt-3.5 grid grid-cols-1 gap-3 md:grid-cols-2">
                {wastageLines.slice(0, 6).map(({ challan, line }) => {
                  const allowed = Number(line.allowedWastagePct || 0);
                  const actual = Number(line.actualWastagePct || 0);
                  const maxScale = Math.max(10, allowed * 2, actual * 1.2);
                  return (
                    <div
                      key={line.id}
                      onClick={() => onInspectChallan(challan)}
                      className="cursor-pointer rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 transition-colors hover:border-[var(--border-strong)]"
                    >
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="font-mono font-semibold text-[var(--text-primary)]">
                          {challan.challanNo} · {line.lot.lotCode}
                        </span>
                        <span
                          className={`font-mono text-[11px] font-medium ${
                            line.isExcessWastage
                              ? "text-[var(--danger)]"
                              : "text-[var(--success)]"
                          }`}
                        >
                          {line.isExcessWastage ? "Excess Shrinkage" : "Within Limit"}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                        {challan.party.name} · Waste {formatQty(line.wastageQty)}{" "}
                        {line.lot.unit}
                      </p>

                      <div className="mt-3 space-y-1.5 text-[11px]">
                        <div className="flex justify-between font-mono tabular-nums">
                          <span className="text-[var(--text-muted)]">
                            Allowed ({allowed}%)
                          </span>
                          <span
                            className={
                              line.isExcessWastage
                                ? "font-semibold text-[var(--danger)]"
                                : "font-semibold text-[var(--success)]"
                            }
                          >
                            Actual ({actual}%)
                          </span>
                        </div>
                        <div className="relative h-1.5 w-full rounded-full bg-[var(--bg-subtle)]">
                          <div
                            className={`h-full rounded-full ${
                              line.isExcessWastage
                                ? "bg-[var(--danger)]"
                                : "bg-[var(--success)]"
                            }`}
                            style={{
                              width: `${Math.min(100, (actual / maxScale) * 100)}%`,
                            }}
                          />
                          <div
                            className="absolute top-0 bottom-0 w-0.5 bg-[var(--accent)]"
                            style={{
                              left: `${Math.min(100, (allowed / maxScale) * 100)}%`,
                            }}
                            title={`Contracted ceiling: ${allowed}%`}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] px-4 py-3">
              <ReceiptIndianRupee className="h-4 w-4 text-[var(--danger)]" />
              <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
                Excess Wastage Debit Notes ({debitNotes.length})
              </h2>
            </div>

            {debitNotes.length === 0 ? (
              <p className="py-8 text-center text-[12px] text-[var(--text-muted)]">
                No excess-wastage debit notes generated.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[12px]">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--text-muted)]">
                      <th className="py-2 pl-4 pr-3">Debit Note #</th>
                      <th className="px-3 py-2">Job-Worker</th>
                      <th className="px-3 py-2">Challan</th>
                      <th className="px-3 py-2 text-right">Excess Qty</th>
                      <th className="px-3 py-2 text-right">Deduction</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="py-2 pl-3 pr-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {debitNotes.map((dn) => (
                      <tr
                        key={dn.id}
                        className="transition-colors hover:bg-[var(--bg-subtle)]/50"
                      >
                        <td className="py-2.5 pl-4 pr-3 font-mono font-semibold text-[var(--text-primary)]">
                          {dn.debitNoteNo}
                        </td>
                        <td className="px-3 py-2.5 font-medium text-[var(--text-primary)]">
                          {dn.party?.name ?? "—"}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[var(--text-secondary)]">
                          {dn.challan?.challanNo ?? "—"}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[var(--danger)]">
                          {formatQty(dn.excessQty)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono font-semibold tabular-nums text-[var(--text-primary)]">
                          {formatINR(dn.deductionAmount)}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[11px]">
                          <span
                            className={
                              dn.status === "SETTLED"
                                ? "font-medium text-[var(--success)]"
                                : "font-medium text-[var(--warning)]"
                            }
                          >
                            {dn.status}
                          </span>
                        </td>
                        <td className="py-2.5 pl-3 pr-4 text-right">
                          {dn.status === "ISSUED" ? (
                            <button
                              type="button"
                              disabled={busyId === dn.id}
                              onClick={() =>
                                setConfirmNote({ note: dn, nextStatus: "SETTLED" })
                              }
                              className="inline-flex items-center gap-1 rounded-[5px] bg-[var(--success)] px-2.5 py-1 text-[11px] font-medium text-white hover:opacity-95"
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              Settle
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={busyId === dn.id}
                              onClick={() =>
                                setConfirmNote({ note: dn, nextStatus: "ISSUED" })
                              }
                              className="inline-flex items-center gap-1 rounded-[5px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                            >
                              <RotateCcw className="h-3 w-3" />
                              Reopen
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* JOB-WORK CHARGES & FINANCIAL REPORTS */}
      {(mode === "charges" || mode === "financial-reports") && (
        <section className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="grid grid-cols-1 divide-y divide-[var(--border-subtle)] border-b border-[var(--border-subtle)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="p-4">
              <span className="text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--text-muted)]">
                Taxable Job-Work Charges
              </span>
              <p className="mt-1 font-mono text-[18px] font-semibold tabular-nums text-[var(--text-primary)]">
                {formatINR(inwardCharges.reduce((s, r) => s + r.base, 0))}
              </p>
            </div>
            <div className="p-4">
              <span className="text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--text-muted)]">
                Input GST on Job-Work
              </span>
              <p className="mt-1 font-mono text-[18px] font-semibold tabular-nums text-[var(--accent)]">
                {formatINR(inwardCharges.reduce((s, r) => s + r.gst, 0))}
              </p>
            </div>
            <div className="p-4">
              <span className="text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--text-muted)]">
                Less: Debit Note Deductions
              </span>
              <p className="mt-1 font-mono text-[18px] font-semibold tabular-nums text-[var(--danger)]">
                {formatINR(
                  debitNotes.reduce(
                    (s, d) => s + Number(d.deductionAmount || 0),
                    0,
                  ),
                )}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[12px]">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--text-muted)]">
                  <th className="py-2 pl-4 pr-3">Inward Challan</th>
                  <th className="px-3 py-2">Processor</th>
                  <th className="px-3 py-2">Lot</th>
                  <th className="px-3 py-2 text-right">Received Qty</th>
                  <th className="px-3 py-2 text-right">Rate</th>
                  <th className="px-3 py-2 text-right">GST %</th>
                  <th className="py-2 pl-3 pr-4 text-right">Gross Bill</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] font-mono tabular-nums">
                {inwardCharges.map((row) => (
                  <tr
                    key={row.id}
                    className="transition-colors hover:bg-[var(--bg-subtle)]/50"
                  >
                    <td className="py-2.5 pl-4 pr-3 font-semibold text-[var(--text-primary)]">
                      {row.challanNo}
                    </td>
                    <td className="px-3 py-2.5 font-sans text-[var(--text-secondary)]">
                      {row.partyName}
                    </td>
                    <td className="px-3 py-2.5 text-[var(--text-secondary)]">
                      {row.lotCode}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {formatQty(row.receivedQty)} {row.unit}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {formatINR(row.rate)}
                    </td>
                    <td className="px-3 py-2.5 text-right">{row.gstRate}%</td>
                    <td className="py-2.5 pl-3 pr-4 text-right font-semibold text-[var(--text-primary)]">
                      {formatINR(row.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* CONFIRMATION DIALOG FOR DEBIT NOTE SETTLEMENT */}
      {confirmNote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-md rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-xl">
            <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
              Confirm Debit Note Status Change
            </h3>
            <p className="mt-2 text-[12px] text-[var(--text-secondary)]">
              Change{" "}
              <strong className="font-mono">{confirmNote.note.debitNoteNo}</strong>{" "}
              ({formatINR(confirmNote.note.deductionAmount)}) to{" "}
              <strong>{confirmNote.nextStatus}</strong>? This action is recorded in the audit trail.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmNote(null)}
                className="rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[12px] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId !== null}
                onClick={handleConfirmStatusChange}
                className="rounded-[6px] bg-[var(--accent)] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[var(--accent-hover)]"
              >
                Confirm {confirmNote.nextStatus}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface ComplianceViewProps {
  mode: "itc04" | "gst-reports" | "deadlines";
  onToast: (msg: string) => void;
}

export function ComplianceView({ mode, onToast }: ComplianceViewProps) {
  const [rows, setRows] = useState<Itc04Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [agingFilter, setAgingFilter] = useState("ALL");

  useEffect(() => {
    let active = true;
    async function loadItc04() {
      setLoading(true);
      try {
        const res = await fetch("/api/app/compliance/itc04?format=json");
        const data = await res.json();
        if (active && res.ok) {
          setRows(data.rows ?? []);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadItc04();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (agingFilter === "ALL") return true;
      if (agingFilter === "OPEN") return r.balanceQty > 0.001;
      if (agingFilter === "WARNING")
        return (
          r.agingStatus === "WARNING_180D" ||
          r.agingStatus === "OVERDUE_180D" ||
          r.agingStatus === "OVERDUE_365D"
        );
      return r.agingStatus === agingFilter;
    });
  }, [rows, agingFilter]);

  const openRows = rows.filter((r) => r.balanceQty > 0.001);
  const overdueRows = rows.filter(
    (r) =>
      r.agingStatus === "OVERDUE_180D" || r.agingStatus === "OVERDUE_365D",
  );
  const warningRows = rows.filter((r) => r.agingStatus === "WARNING_180D");

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[var(--text-primary)]">
            {mode === "deadlines"
              ? "Deadline Calendar"
              : mode === "gst-reports"
                ? "GST Reports"
                : "ITC-04 Compliance"}
          </h1>
          <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">
            Section 143 180-day input return tracking, 365-day capital goods window, and Table 4 / Table 5 exports
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/api/app/compliance/itc04?format=csv"
            onClick={() => onToast("Downloading ITC-04 CSV register...")}
            className="inline-flex items-center gap-1.5 rounded-[6px] bg-[var(--accent)] px-3 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
          >
            <Download className="h-3.5 w-3.5" />
            Export ITC-04 CSV
          </a>
          <a
            href="/api/app/compliance/itc04?format=json"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <FileJson className="h-3.5 w-3.5 text-[var(--accent)]" />
            Export JSON
          </a>
        </div>
      </div>

      {/* Statutory Filing Notice */}
      <div className="flex items-start gap-2 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-[12px] text-[var(--text-secondary)]">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
        <span>
          <strong>Compliance Preparation Register:</strong> CSV and JSON exports prepare Table 4 &amp; Table 5 schedules from challan records and do not file directly to the GSTN portal.
        </span>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <span className="text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--text-muted)]">
            ITC-04 Lines
          </span>
          <p className="mt-1 font-mono text-[20px] font-semibold tabular-nums text-[var(--text-primary)]">
            {rows.length}
          </p>
        </div>
        <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <span className="text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--text-muted)]">
            Open Dispatches
          </span>
          <p className="mt-1 font-mono text-[20px] font-semibold tabular-nums text-[var(--accent)]">
            {openRows.length}
          </p>
        </div>
        <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <span className="text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--text-muted)]">
            &le;30d to 180d Limit
          </span>
          <p className="mt-1 font-mono text-[20px] font-semibold tabular-nums text-[var(--warning)]">
            {warningRows.length}
          </p>
        </div>
        <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <span className="text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--text-muted)]">
            Overdue (&gt;180d)
          </span>
          <p className="mt-1 font-mono text-[20px] font-semibold tabular-nums text-[var(--danger)]">
            {overdueRows.length}
          </p>
        </div>
      </div>

      {/* DEADLINE TIMELINE */}
      {mode === "deadlines" && (
        <section className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-2.5">
            <CalendarClock className="h-4 w-4 text-[var(--accent)]" />
            <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
              180-Day Input Return Countdown
            </h2>
          </div>

          <div className="mt-3 divide-y divide-[var(--border-subtle)]">
            {openRows.length === 0 ? (
              <p className="py-6 text-center text-[12px] text-[var(--text-muted)]">
                No open outward dispatches currently pending statutory return.
              </p>
            ) : (
              openRows.map((row, idx) => {
                const progress = Math.min(
                  100,
                  Math.round((row.daysElapsed / 180) * 100),
                );
                const deadlineDate = new Date(
                  new Date(row.challanDate).getTime() + 180 * 86400000,
                ).toLocaleDateString("en-IN");

                return (
                  <div key={idx} className="py-3 text-[12px]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono font-semibold text-[var(--text-primary)]">
                          {row.challanNo}
                        </span>{" "}
                        · {row.jobWorkerName} ({row.lotCode}:{" "}
                        {formatQty(row.balanceQty)} {row.unit})
                      </div>
                      <span className="font-mono text-[11px] font-medium tabular-nums text-[var(--warning)]">
                        Due {deadlineDate} ({row.daysRemaining180}d left)
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                      <div
                        className={`h-full rounded-full ${
                          row.daysRemaining180 < 0
                            ? "bg-[var(--danger)]"
                            : row.daysRemaining180 <= 30
                              ? "bg-[var(--warning)]"
                              : "bg-[var(--accent)]"
                        }`}
                        style={{ width: `${Math.max(5, progress)}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      )}

      {/* ITC-04 TABLE */}
      <section className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3">
          <div className="flex items-center gap-2">
            <FileCheck2 className="h-4 w-4 text-[var(--accent)]" />
            <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
              ITC-04 Table 4 &amp; Table 5 Register
            </h2>
          </div>

          <select
            value={agingFilter}
            onChange={(e) => setAgingFilter(e.target.value)}
            className="rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[12px] text-[var(--text-primary)]"
          >
            <option value="ALL">All Records ({rows.length})</option>
            <option value="OPEN">Open Balance Only ({openRows.length})</option>
            <option value="WARNING">Warnings &amp; Overdue</option>
          </select>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12 text-[12px] text-[var(--text-muted)]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-[var(--accent)]" />
            Computing Section 143 aging schedules...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[12px]">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--text-muted)]">
                  <th className="py-2 pl-4 pr-3">Table</th>
                  <th className="px-3 py-2">Challan</th>
                  <th className="px-3 py-2">Job-Worker / GSTIN</th>
                  <th className="px-3 py-2">Lot / HSN</th>
                  <th className="px-3 py-2 text-right">Open Bal</th>
                  <th className="px-3 py-2 text-right">Taxable Value</th>
                  <th className="py-2 pl-3 pr-4 text-right">Aging</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filtered.map((r, i) => (
                  <tr
                    key={i}
                    className="transition-colors hover:bg-[var(--bg-subtle)]/50"
                  >
                    <td className="py-2.5 pl-4 pr-3 font-mono text-[11px] text-[var(--text-secondary)]">
                      {r.table}
                    </td>
                    <td className="px-3 py-2.5 font-mono font-semibold text-[var(--text-primary)]">
                      {r.challanNo}
                      <div className="text-[10px] font-normal text-[var(--text-muted)]">
                        {r.challanDate}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="font-medium text-[var(--text-primary)]">
                        {r.jobWorkerName}
                      </p>
                      <p className="font-mono text-[10px] text-[var(--text-muted)]">
                        {r.jobWorkerGstin}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 font-mono">
                      {r.lotCode}
                      <div className="text-[10px] text-[var(--text-muted)]">
                        HSN {r.hsnCode || "—"}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      {formatQty(r.balanceQty)} {r.unit}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      {formatINR(r.taxableValue)}
                    </td>
                    <td className="py-2.5 pl-3 pr-4 text-right font-mono text-[11px]">
                      <span
                        className={`inline-flex items-center gap-1 font-medium ${
                          r.agingStatus.startsWith("OVERDUE")
                            ? "text-[var(--danger)]"
                            : r.agingStatus === "WARNING_180D"
                              ? "text-[var(--warning)]"
                              : "text-[var(--success)]"
                        }`}
                      >
                        {r.agingStatus.startsWith("OVERDUE") && (
                          <AlertTriangle className="h-3 w-3" />
                        )}
                        {r.agingStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
