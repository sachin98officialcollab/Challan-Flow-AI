"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpDown,
  ArrowUpRight,
  CheckCircle2,
  FileText,
  Filter,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import type { ChallanItem, LotItem, PartyItem } from "./types";
import { formatINR, formatQty } from "./types";

interface ChallansViewProps {
  challans: ChallanItem[];
  parties: PartyItem[];
  lots: LotItem[];
  role: string;
  canViewFinancials: boolean;
  initialDirection?: "OUTWARD" | "INWARD";
  initialCreateOpen?: boolean;
  selectedChallan: ChallanItem | null;
  onSelectChallan: (challan: ChallanItem | null) => void;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function ChallansView({
  challans,
  parties,
  lots,
  role,
  canViewFinancials,
  initialDirection = "OUTWARD",
  initialCreateOpen = false,
  selectedChallan,
  onSelectChallan,
  onRefresh,
  onToast,
}: ChallansViewProps) {
  const [directionTab, setDirectionTab] = useState<"ALL" | "OUTWARD" | "INWARD">("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [partyFilter, setPartyFilter] = useState<string>("ALL");
  const [dateFrom, setDateFrom] = useState<string>("");
  const [dateTo, setDateTo] = useState<string>("");
  const [search, setSearch] = useState<string>("");
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 12;

  // Create Challan state
  const [createOpen, setCreateOpen] = useState(initialCreateOpen);
  const [direction, setDirection] = useState<"OUTWARD" | "INWARD">(initialDirection);
  const [partyId, setPartyId] = useState(parties[0]?.id ?? "");
  const [challanNo, setChallanNo] = useState("");
  const [challanDate, setChallanDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [vehicleNo, setVehicleNo] = useState("");
  const [ewayBillNo, setEwayBillNo] = useState("");
  const [notes, setNotes] = useState("");
  const [selectedLotId, setSelectedLotId] = useState(lots[0]?.id ?? "");
  const [lineQty, setLineQty] = useState("");
  const [jobWorkRate, setJobWorkRate] = useState("15");
  const [gstRate, setGstRate] = useState("5");
  const [submitting, setSubmitting] = useState(false);

  // Mutation states for drawer (Approve Hold / Void)
  const [actionReason, setActionReason] = useState("");
  const [waiveDebitNote, setWaiveDebitNote] = useState(false);
  const [confirmVoidOpen, setConfirmVoidOpen] = useState(false);
  const [mutating, setMutating] = useState(false);

  const canMutateLifecycle = role === "FACTORY_ADMIN" || role === "ACCOUNTANT";

  const filtered = useMemo(() => {
    const list = challans.filter((c) => {
      if (directionTab !== "ALL" && c.direction !== directionTab) return false;
      if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
      if (partyFilter !== "ALL" && c.party.id !== partyFilter) return false;
      const dStr = new Date(c.challanDate).toISOString().slice(0, 10);
      if (dateFrom && dStr < dateFrom) return false;
      if (dateTo && dStr > dateTo) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchNo = c.challanNo.toLowerCase().includes(q);
        const matchParty = c.party.name.toLowerCase().includes(q);
        const matchVehicle = (c.vehicleNo ?? "").toLowerCase().includes(q);
        const matchLot = c.lines.some(
          (l) =>
            l.lot.lotCode.toLowerCase().includes(q) ||
            l.lot.itemName.toLowerCase().includes(q),
        );
        if (!matchNo && !matchParty && !matchVehicle && !matchLot) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const diff =
        new Date(a.challanDate).getTime() - new Date(b.challanDate).getTime();
      return sortAsc ? diff : -diff;
    });
  }, [
    challans,
    directionTab,
    statusFilter,
    partyFilter,
    dateFrom,
    dateTo,
    search,
    sortAsc,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const effectivePartyId = partyId || parties[0]?.id;
    const effectiveLotId = selectedLotId || lots[0]?.id;
    if (!effectivePartyId || !effectiveLotId || !challanNo || !lineQty) {
      onToast("Select party, material lot, challan number, and quantity.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/app/challans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          partyId: effectivePartyId,
          challanNo,
          challanDate,
          direction,
          vehicleNo,
          ewayBillNo,
          notes,
          lines: [
            {
              lotId: effectiveLotId,
              qty: Number(lineQty),
              jobWorkRate: canViewFinancials ? Number(jobWorkRate || 0) : 0,
              gstRate: canViewFinancials ? Number(gstRate || 5) : 0,
            },
          ],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error ?? "Failed to record challan.");
        return;
      }
      setChallanNo("");
      setLineQty("");
      setVehicleNo("");
      setEwayBillNo("");
      setNotes("");
      setCreateOpen(false);
      onToast(
        data.debitNotes?.length
          ? `Challan saved with WASTAGE HOLD — auto-issued ${data.debitNotes.length} Debit Note(s).`
          : `${direction} challan recorded and FIFO ledger updated.`,
      );
      await onRefresh();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLifecycleMutation(action: "APPROVE_WASTAGE_HOLD" | "VOID") {
    if (!selectedChallan) return;
    setMutating(true);
    try {
      const res = await fetch("/api/app/challans", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: selectedChallan.id,
          action,
          reason: actionReason,
          waiveDebitNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error ?? "Mutation failed.");
        return;
      }
      setActionReason("");
      setWaiveDebitNote(false);
      setConfirmVoidOpen(false);
      onSelectChallan(null);
      onToast(
        action === "APPROVE_WASTAGE_HOLD"
          ? "Wastage hold cleared and challan verified."
          : `Challan ${data.challanNo} voided and stock balances restored.`,
      );
      await onRefresh();
    } finally {
      setMutating(false);
    }
  }

  const drawerTimeline = useMemo(() => {
    if (!selectedChallan) return [];
    const steps: {
      title: string;
      detail: string;
      state: "done" | "warn" | "pending";
    }[] = [
      {
        title:
          selectedChallan.direction === "OUTWARD"
            ? "Outward Challan Recorded"
            : "Inward Receipt Recorded",
        detail: `${new Date(selectedChallan.challanDate).toLocaleDateString("en-IN")} · ${selectedChallan.party.name}${
          selectedChallan.createdBy?.name
            ? ` · By ${selectedChallan.createdBy.name}`
            : ""
        }`,
        state: "done",
      },
    ];

    if (selectedChallan.direction === "OUTWARD") {
      const totalOpen = selectedChallan.lines.reduce(
        (s, l) => s + Number(l.balanceQty || 0),
        0,
      );
      steps.push({
        title: "FIFO Job-Work Balance Tracking",
        detail:
          totalOpen > 0
            ? `${formatQty(totalOpen)} ${selectedChallan.lines[0]?.lot.unit ?? "units"} open at processor (Sec 143 180-day window active)`
            : "Fully settled via inward return challans",
        state: totalOpen > 0 ? "pending" : "done",
      });
    } else {
      const hasExcess = selectedChallan.lines.some((l) => l.isExcessWastage);
      steps.push({
        title: "Wastage & Quantity Reconciliation",
        detail: hasExcess
          ? "Actual wastage exceeded contracted tolerance"
          : "Within allowed wastage tolerance",
        state: hasExcess ? "warn" : "done",
      });

      if (selectedChallan.status === "WASTAGE_HOLD") {
        steps.push({
          title: "Verification Hold Active",
          detail:
            selectedChallan.debitNotes.length > 0
              ? `${selectedChallan.debitNotes.length} excess-wastage debit note(s) generated`
              : "Awaiting inspection clearance",
          state: "warn",
        });
      } else {
        steps.push({
          title: "Ledger Verified",
          detail: "In-house stock and FIFO outward balances updated",
          state: "done",
        });
      }
    }

    return steps;
  }, [selectedChallan]);

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-3 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[var(--text-primary)]">
            Delivery Challans
          </h1>
          <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">
            Outward dispatches, inward returns, FIFO settlement balances, and wastage verification
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setDirection("OUTWARD");
              setCreateOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-[6px] bg-[var(--accent)] px-3 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
          >
            <Plus className="h-3.5 w-3.5" />
            New Outward
          </button>
          <button
            type="button"
            onClick={() => {
              setDirection("INWARD");
              setCreateOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
          >
            <ArrowDownLeft className="h-3.5 w-3.5 text-[var(--success)]" />
            Record Inward Return
          </button>
        </div>
      </div>

      {/* Ledger Table Surface */}
      <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        {/* Direction Tabs + Filter Bar */}
        <div className="flex flex-col justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3 lg:flex-row lg:items-center">
          <div className="inline-flex rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5 text-[12px]">
            {(
              [
                { id: "ALL", label: `All (${challans.length})` },
                {
                  id: "OUTWARD",
                  label: `Outward (${challans.filter((c) => c.direction === "OUTWARD").length})`,
                },
                {
                  id: "INWARD",
                  label: `Inward (${challans.filter((c) => c.direction === "INWARD").length})`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setDirectionTab(tab.id);
                  setPage(1);
                }}
                className={`rounded-[4px] px-2.5 py-1 font-medium transition-colors ${
                  directionTab === tab.id
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[190px] flex-1 sm:flex-initial">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search challan, lot, vehicle..."
                className="w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-1 pl-8 pr-2.5 text-[12px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <select
              value={partyFilter}
              onChange={(e) => {
                setPartyFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[12px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="ALL">All Job-Workers</option>
              {parties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[12px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="VERIFIED">Verified</option>
              <option value="WASTAGE_HOLD">Wastage Hold</option>
              <option value="DRAFT">Draft</option>
            </select>

            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              title="From date"
              className="rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 font-mono text-[11px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              title="To date"
              className="rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 font-mono text-[11px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
        </div>

        {/* Desktop Data Table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--text-muted)]">
                <th className="py-2 pl-4 pr-3">Challan No</th>
                <th className="px-3 py-2">
                  <button
                    type="button"
                    onClick={() => setSortAsc((v) => !v)}
                    className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                  >
                    Date
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-2">Direction</th>
                <th className="px-3 py-2">Job-Worker</th>
                <th className="px-3 py-2">Lot &amp; Quantities</th>
                <th className="px-3 py-2">Wastage</th>
                <th className="py-2 pl-3 pr-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {paged.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-12 text-center text-[12px] text-[var(--text-muted)]"
                  >
                    <Filter className="mx-auto mb-1.5 h-4 w-4 opacity-60" />
                    No challans match your current filter criteria.
                  </td>
                </tr>
              ) : (
                paged.map((c) => {
                  const firstLine = c.lines[0];
                  return (
                    <tr
                      key={c.id}
                      onClick={() => onSelectChallan(c)}
                      className="cursor-pointer transition-colors hover:bg-[var(--bg-subtle)]/70"
                    >
                      <td className="py-2.5 pl-4 pr-3 font-mono text-[12px] font-medium text-[var(--text-primary)]">
                        {c.challanNo}
                        {c.vehicleNo && (
                          <div className="text-[11px] font-normal text-[var(--text-muted)]">
                            {c.vehicleNo}
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[12px] text-[var(--text-secondary)]">
                        {new Date(c.challanDate).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "2-digit",
                        })}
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
                      <td className="px-3 py-2.5">
                        <p className="font-medium text-[var(--text-primary)]">
                          {c.party.name}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          {c.party.processType}
                        </p>
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[12px] tabular-nums text-[var(--text-secondary)]">
                        {firstLine ? (
                          <div>
                            <span className="font-medium text-[var(--text-primary)]">
                              {firstLine.lot.lotCode}
                            </span>{" "}
                            ·{" "}
                            {c.direction === "OUTWARD"
                              ? `Sent ${formatQty(firstLine.sentQty)} (Bal ${formatQty(firstLine.balanceQty)})`
                              : `Recv ${formatQty(firstLine.receivedQty)} / ${formatQty(firstLine.sentQty)}`}{" "}
                            {firstLine.lot.unit}
                          </div>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[12px] tabular-nums">
                        {c.direction === "INWARD" && firstLine ? (
                          <span
                            className={
                              firstLine.isExcessWastage
                                ? "font-medium text-[var(--danger)]"
                                : "text-[var(--text-secondary)]"
                            }
                          >
                            {firstLine.actualWastagePct}% (Max{" "}
                            {firstLine.allowedWastagePct}%)
                          </span>
                        ) : (
                          <span className="text-[var(--text-muted)]">—</span>
                        )}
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
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Rows */}
        <div className="divide-y divide-[var(--border-subtle)] md:hidden">
          {paged.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onSelectChallan(c)}
              className="w-full px-4 py-3 text-left transition-colors hover:bg-[var(--bg-subtle)]/60"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[12px] font-semibold text-[var(--text-primary)]">
                  {c.challanNo}
                </span>
                <span
                  className={`font-mono text-[11px] font-medium ${
                    c.status === "WASTAGE_HOLD"
                      ? "text-[var(--danger)]"
                      : "text-[var(--success)]"
                  }`}
                >
                  {c.status}
                </span>
              </div>
              <p className="mt-0.5 text-[12px] font-medium text-[var(--text-secondary)]">
                {c.party.name} · {c.direction}
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                {new Date(c.challanDate).toLocaleDateString("en-IN")}
                {c.lines[0] ? ` · ${c.lines[0].lot.lotCode}` : ""}
              </p>
            </button>
          ))}
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 text-[12px] text-[var(--text-muted)]">
          <span>
            {filtered.length === 0
              ? "0 records"
              : `Showing ${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, filtered.length)} of ${filtered.length}`}
          </span>
          {filtered.length > pageSize && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-[5px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] disabled:opacity-40"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-[5px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>

      {/* SLIDE-OVER CHALLAN DETAIL DRAWER */}
      {selectedChallan && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="flex h-full w-full max-w-xl flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-[15px] font-semibold text-[var(--text-primary)]">
                    {selectedChallan.challanNo}
                  </span>
                  <span
                    className={`font-mono text-[11px] font-medium ${
                      selectedChallan.status === "WASTAGE_HOLD"
                        ? "text-[var(--danger)]"
                        : "text-[var(--success)]"
                    }`}
                  >
                    {selectedChallan.status}
                  </span>
                </div>
                <p className="text-[12px] text-[var(--text-muted)]">
                  {selectedChallan.direction} Challan ·{" "}
                  {new Date(selectedChallan.challanDate).toLocaleDateString("en-IN")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onSelectChallan(null);
                  setConfirmVoidOpen(false);
                }}
                className="rounded-[6px] p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
              {/* Party & Transport Metadata */}
              <div className="grid grid-cols-2 gap-4 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-[12px]">
                <div>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    Job-Work Party
                  </span>
                  <p className="mt-0.5 font-medium text-[var(--text-primary)]">
                    {selectedChallan.party.name}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {selectedChallan.party.processType} (Max{" "}
                    {selectedChallan.party.allowedWastagePct}% waste)
                  </p>
                </div>
                <div>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    Transport &amp; E-Way
                  </span>
                  <p className="mt-0.5 font-mono font-medium text-[var(--text-primary)]">
                    {selectedChallan.vehicleNo || "No vehicle recorded"}
                  </p>
                  <p className="font-mono text-[11px] text-[var(--text-muted)]">
                    EWB: {selectedChallan.ewayBillNo || "—"}
                  </p>
                </div>
              </div>

              {/* Transaction Timeline */}
              <div>
                <h3 className="text-[11px] font-medium uppercase tracking-[0.05em] text-[var(--text-muted)]">
                  Transaction Timeline
                </h3>
                <div className="mt-2.5 space-y-2.5 border-l border-[var(--border-subtle)] pl-3.5">
                  {drawerTimeline.map((step, i) => (
                    <div key={i} className="relative">
                      <span
                        className={`absolute -left-[17px] top-1.5 h-2 w-2 rounded-full ${
                          step.state === "warn"
                            ? "bg-[var(--danger)]"
                            : step.state === "pending"
                              ? "bg-[var(--warning)]"
                              : "bg-[var(--success)]"
                        }`}
                      />
                      <p className="text-[12px] font-medium text-[var(--text-primary)]">
                        {step.title}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {step.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Line Items & Reconciliation */}
              <div>
                <h3 className="text-[11px] font-medium uppercase tracking-[0.05em] text-[var(--text-muted)]">
                  Material Lines &amp; Quantities
                </h3>
                <div className="mt-2 divide-y divide-[var(--border-subtle)] rounded-[6px] border border-[var(--border-subtle)]">
                  {selectedChallan.lines.map((line) => (
                    <div key={line.id} className="p-3 text-[12px]">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="font-mono font-semibold text-[var(--accent)]">
                            {line.lot.lotCode}
                          </span>
                          <span className="ml-2 font-medium text-[var(--text-primary)]">
                            {line.lot.itemName}
                          </span>
                        </div>
                        <span className="font-mono text-[11px] text-[var(--text-muted)]">
                          {line.lot.unit}
                        </span>
                      </div>

                      <div className="mt-2.5 grid grid-cols-3 gap-2 rounded-[5px] bg-[var(--bg-canvas)] px-3 py-2 font-mono tabular-nums">
                        <div>
                          <span className="block font-sans text-[10px] text-[var(--text-muted)]">
                            Sent / Settled
                          </span>
                          <span className="font-medium text-[var(--text-primary)]">
                            {formatQty(line.sentQty)}
                          </span>
                        </div>
                        <div>
                          <span className="block font-sans text-[10px] text-[var(--text-muted)]">
                            Received
                          </span>
                          <span className="font-medium text-[var(--success)]">
                            {formatQty(line.receivedQty)}
                          </span>
                        </div>
                        <div>
                          <span className="block font-sans text-[10px] text-[var(--text-muted)]">
                            {selectedChallan.direction === "OUTWARD"
                              ? "Balance Qty"
                              : "Wastage"}
                          </span>
                          <span
                            className={`font-medium ${
                              line.isExcessWastage
                                ? "text-[var(--danger)]"
                                : "text-[var(--text-primary)]"
                            }`}
                          >
                            {selectedChallan.direction === "OUTWARD"
                              ? formatQty(line.balanceQty)
                              : `${formatQty(line.wastageQty)} (${line.actualWastagePct}%)`}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Linked Debit Notes (RBAC Protected) */}
              {canViewFinancials && selectedChallan.debitNotes.length > 0 && (
                <div>
                  <h3 className="text-[11px] font-medium uppercase tracking-[0.05em] text-[var(--text-muted)]">
                    Linked Excess-Wastage Debit Notes
                  </h3>
                  <div className="mt-2 divide-y divide-[var(--border-subtle)] rounded-[6px] border border-[var(--border-subtle)]">
                    {selectedChallan.debitNotes.map((dn) => (
                      <div
                        key={dn.id}
                        className="flex items-center justify-between p-3 text-[12px]"
                      >
                        <div>
                          <p className="font-mono font-semibold text-[var(--danger)]">
                            {dn.debitNoteNo}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                            {dn.reason}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-mono text-[13px] font-semibold tabular-nums text-[var(--text-primary)]">
                            {formatINR(dn.deductionAmount)}
                          </p>
                          <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                            {dn.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Contextual Authorized Actions */}
              {canMutateLifecycle && (
                <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
                  <h3 className="text-[11px] font-medium uppercase tracking-[0.05em] text-[var(--text-muted)]">
                    Governance &amp; Ledger Actions
                  </h3>

                  {selectedChallan.status === "WASTAGE_HOLD" && (
                    <div className="space-y-2.5 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-[12px]">
                      <p className="font-medium text-[var(--text-primary)]">
                        Approve &amp; Clear Wastage Hold
                      </p>
                      <input
                        type="text"
                        value={actionReason}
                        onChange={(e) => setActionReason(e.target.value)}
                        placeholder="Inspection approval note (e.g. Verified shrinkage tolerance)"
                        className="w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[12px] text-[var(--text-primary)]"
                      />
                      <label className="flex items-center gap-2 text-[12px] text-[var(--text-secondary)]">
                        <input
                          type="checkbox"
                          checked={waiveDebitNote}
                          onChange={(e) => setWaiveDebitNote(e.target.checked)}
                          className="rounded"
                        />
                        Waive un-settled ISSUED debit note on this challan
                      </label>
                      <button
                        type="button"
                        disabled={mutating}
                        onClick={() => handleLifecycleMutation("APPROVE_WASTAGE_HOLD")}
                        className="inline-flex items-center gap-1.5 rounded-[6px] bg-[var(--success)] px-3 py-1.5 text-[12px] font-medium text-white hover:opacity-95 disabled:opacity-50"
                      >
                        {mutating ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        )}
                        Clear Hold &amp; Verify
                      </button>
                    </div>
                  )}

                  {!confirmVoidOpen ? (
                    <button
                      type="button"
                      onClick={() => setConfirmVoidOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[12px] font-medium text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Void Challan &amp; Reverse Stock Ledger
                    </button>
                  ) : (
                    <div className="space-y-2.5 rounded-[6px] border border-rose-500/30 bg-[var(--danger-soft)] p-3.5 text-[12px]">
                      <p className="font-medium text-[var(--danger)]">
                        Confirm Atomic Ledger Rollback
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        Reverses lot stock buckets, restores open outward balances, and removes un-settled debit notes.
                      </p>
                      <input
                        type="text"
                        value={actionReason}
                        onChange={(e) => setActionReason(e.target.value)}
                        placeholder="Reason for voiding challan..."
                        className="w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[12px] text-[var(--text-primary)]"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={mutating}
                          onClick={() => handleLifecycleMutation("VOID")}
                          className="rounded-[6px] bg-[var(--danger)] px-3 py-1.5 text-[12px] font-medium text-white hover:opacity-95 disabled:opacity-50"
                        >
                          {mutating ? "Reversing..." : "Confirm Void"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmVoidOpen(false)}
                          className="rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[12px] text-[var(--text-secondary)]"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CREATE CHALLAN MODAL */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-lg rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-[var(--accent)]" />
                <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
                  Record {direction === "OUTWARD" ? "Outward Dispatch" : "Inward Return"} Challan
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="mt-4 space-y-3.5 text-[12px]">
              <div className="grid grid-cols-2 gap-1 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5">
                <button
                  type="button"
                  onClick={() => setDirection("OUTWARD")}
                  className={`rounded-[4px] py-1.5 font-medium transition-colors ${
                    direction === "OUTWARD"
                      ? "bg-[var(--accent)] text-white"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  Outward (Dispatch)
                </button>
                <button
                  type="button"
                  onClick={() => setDirection("INWARD")}
                  className={`rounded-[4px] py-1.5 font-medium transition-colors ${
                    direction === "INWARD"
                      ? "bg-[var(--success)] text-white"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  Inward (Return)
                </button>
              </div>

              <div>
                <label className="block font-medium text-[var(--text-secondary)]">
                  Job-Work Party *
                </label>
                <select
                  required
                  value={partyId || parties[0]?.id || ""}
                  onChange={(e) => setPartyId(e.target.value)}
                  className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-[12px] text-[var(--text-primary)]"
                >
                  {parties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.processType} · Max {p.allowedWastagePct}% waste)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[var(--text-secondary)]">
                    Challan Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={challanNo}
                    onChange={(e) => setChallanNo(e.target.value)}
                    placeholder="DC-2026-108"
                    className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-[12px] text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[var(--text-secondary)]">
                    Challan Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={challanDate}
                    onChange={(e) => setChallanDate(e.target.value)}
                    className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-[12px] text-[var(--text-primary)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[var(--text-secondary)]">
                    Material Lot *
                  </label>
                  <select
                    required
                    value={selectedLotId || lots[0]?.id || ""}
                    onChange={(e) => setSelectedLotId(e.target.value)}
                    className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-[12px] text-[var(--text-primary)]"
                  >
                    {lots.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.lotCode} — {l.itemName} (In: {l.inHouseQty} / JW:{" "}
                        {l.atJobWorkQty} {l.unit})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-[var(--text-secondary)]">
                    {direction === "OUTWARD" ? "Dispatch Qty *" : "Received Qty *"}
                  </label>
                  <input
                    type="number"
                    step="0.001"
                    min="0.001"
                    required
                    value={lineQty}
                    onChange={(e) => setLineQty(e.target.value)}
                    placeholder="500"
                    className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-[12px] text-[var(--text-primary)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {canViewFinancials && (
                  <div>
                    <label className="block font-medium text-[var(--text-secondary)]">
                      Job Rate (₹)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={jobWorkRate}
                      onChange={(e) => setJobWorkRate(e.target.value)}
                      className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-[12px] text-[var(--text-primary)]"
                    />
                  </div>
                )}
                <div>
                  <label className="block font-medium text-[var(--text-secondary)]">
                    Vehicle No
                  </label>
                  <input
                    type="text"
                    value={vehicleNo}
                    onChange={(e) => setVehicleNo(e.target.value)}
                    placeholder="GJ05BT1234"
                    className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-[12px] text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[var(--text-secondary)]">
                    E-Way Bill
                  </label>
                  <input
                    type="text"
                    value={ewayBillNo}
                    onChange={(e) => setEwayBillNo(e.target.value)}
                    placeholder="12-digit"
                    className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-[12px] text-[var(--text-primary)]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || parties.length === 0 || lots.length === 0}
                className="flex w-full items-center justify-center gap-1.5 rounded-[6px] bg-[var(--accent)] px-4 py-2 text-[12px] font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Reconciling Ledger...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Confirm &amp; Post {direction} Challan
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
