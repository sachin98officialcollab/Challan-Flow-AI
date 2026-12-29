"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Layers,
  Loader2,
  Plus,
  Search,
  Users,
  X,
} from "lucide-react";
import type { ChallanItem, LotItem, PartyItem } from "./types";
import { formatINR, formatQty } from "./types";

interface InventoryViewProps {
  mode: "lots" | "movements" | "reconciliation";
  lots: LotItem[];
  challans: ChallanItem[];
  canViewFinancials: boolean;
  initialAddLotOpen?: boolean;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function InventoryView({
  mode,
  lots,
  challans,
  canViewFinancials,
  initialAddLotOpen = false,
  onRefresh,
  onToast,
}: InventoryViewProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedLot, setSelectedLot] = useState<LotItem | null>(null);
  const [addOpen, setAddOpen] = useState(initialAddLotOpen);

  // Add Lot Form
  const [lotCode, setLotCode] = useState("");
  const [itemName, setItemName] = useState("");
  const [hsnCode, setHsnCode] = useState("5208");
  const [unit, setUnit] = useState<"MTR" | "KG" | "PCS" | "ROLL">("MTR");
  const [initialQty, setInitialQty] = useState("");
  const [unitValue, setUnitValue] = useState("");
  const [creating, setCreating] = useState(false);

  const filteredLots = useMemo(() => {
    return lots.filter((l) => {
      if (statusFilter !== "ALL" && l.status !== statusFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        l.lotCode.toLowerCase().includes(q) ||
        l.itemName.toLowerCase().includes(q) ||
        (l.hsnCode ?? "").toLowerCase().includes(q)
      );
    });
  }, [lots, statusFilter, search]);

  const lotMovements = useMemo(() => {
    if (!selectedLot) return [];
    return challans.filter((c) =>
      c.lines.some((line) => line.lot.id === selectedLot.id),
    );
  }, [selectedLot, challans]);

  async function handleCreateLot(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/app/lots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lotCode,
          itemName,
          hsnCode,
          unit,
          initialQty: Number(initialQty),
          unitValue: canViewFinancials ? Number(unitValue || 0) : 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error ?? "Failed to create lot.");
        return;
      }
      setLotCode("");
      setItemName("");
      setInitialQty("");
      setUnitValue("");
      setAddOpen(false);
      onToast(`Material lot ${data.lot.lotCode} added to in-house stock.`);
      await onRefresh();
    } finally {
      setCreating(false);
    }
  }

  const pageTitle =
    mode === "movements"
      ? "Stock Movement"
      : mode === "reconciliation"
        ? "Reconciliation"
        : "Raw Material Lots";

  const pageSubtitle =
    mode === "movements"
      ? "Chronological outward dispatches and inward returns across lots and processors"
      : mode === "reconciliation"
        ? "Lot-level opening vs. in-house, at-job-work, and cumulative wastage reconciliation"
        : "Track live in-house inventory, quantities held at external processors, and shrinkage";

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[var(--text-primary)]">
            {pageTitle}
          </h1>
          <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">
            {pageSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-[6px] bg-[var(--accent)] px-3 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Material Lot
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search lot code, item description, HSN..."
            className="w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-1 pl-8 pr-2.5 text-[12px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[12px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
        >
          <option value="ALL">All Lifecycle States</option>
          <option value="IN_HOUSE">In-House</option>
          <option value="AT_JOB_WORK">At Job-Work</option>
          <option value="PARTIAL_RETURNED">Partial Returned</option>
          <option value="COMPLETED">Completed</option>
        </select>
      </div>

      {/* LOTS VIEW */}
      {mode === "lots" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredLots.map((lot) => {
            const initial = Math.max(0.001, Number(lot.initialQty));
            const inHouse = Number(lot.inHouseQty);
            const atJw = Number(lot.atJobWorkQty);
            const waste = Number(lot.wastageQty);

            const inHousePct = Math.min(100, Math.round((inHouse / initial) * 100));
            const atJwPct = Math.min(100, Math.round((atJw / initial) * 100));
            const wastePct = Math.min(100, Math.round((waste / initial) * 100));

            return (
              <div
                key={lot.id}
                onClick={() => setSelectedLot(lot)}
                className="cursor-pointer rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 transition-colors hover:border-[var(--border-strong)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[13px] font-semibold text-[var(--accent)]">
                        {lot.lotCode}
                      </span>
                      {lot.hsnCode && (
                        <span className="font-mono text-[11px] text-[var(--text-muted)]">
                          HSN {lot.hsnCode}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[13px] font-medium text-[var(--text-primary)]">
                      {lot.itemName}
                    </p>
                  </div>
                  <span className="font-mono text-[11px] font-medium text-[var(--text-muted)]">
                    {lot.status}
                  </span>
                </div>

                {/* Horizontal Stock Distribution Bar */}
                <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  <div className="flex h-full w-full">
                    <div
                      className="bg-[var(--success)]"
                      style={{ width: `${inHousePct}%` }}
                      title={`In-House: ${inHouse}`}
                    />
                    <div
                      className="bg-[var(--warning)]"
                      style={{ width: `${atJwPct}%` }}
                      title={`At Job-Work: ${atJw}`}
                    />
                    <div
                      className="bg-[var(--danger)]"
                      style={{ width: `${wastePct}%` }}
                      title={`Wastage: ${waste}`}
                    />
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 font-mono text-[12px] tabular-nums">
                  <div>
                    <span className="block font-sans text-[10px] text-[var(--text-muted)]">
                      In-House
                    </span>
                    <span className="font-medium text-[var(--success)]">
                      {formatQty(inHouse)} {lot.unit}
                    </span>
                  </div>
                  <div>
                    <span className="block font-sans text-[10px] text-[var(--text-muted)]">
                      At Job-Work
                    </span>
                    <span className="font-medium text-[var(--warning)]">
                      {formatQty(atJw)} {lot.unit}
                    </span>
                  </div>
                  <div>
                    <span className="block font-sans text-[10px] text-[var(--text-muted)]">
                      Wastage
                    </span>
                    <span className="font-medium text-[var(--danger)]">
                      {formatQty(waste)} {lot.unit}
                    </span>
                  </div>
                </div>

                {canViewFinancials && (
                  <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5 text-[11px] text-[var(--text-muted)]">
                    <span>
                      Rate: {formatINR(lot.unitValue)} / {lot.unit}
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-[var(--text-primary)]">
                      Stock Value: {formatINR((inHouse + atJw) * Number(lot.unitValue))}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* RECONCILIATION TABLE VIEW */}
      {mode === "reconciliation" && (
        <div className="overflow-x-auto rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <table className="w-full border-collapse text-left text-[12px]">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--text-muted)]">
                <th className="py-2 pl-4 pr-3">Lot Code</th>
                <th className="px-3 py-2">Material</th>
                <th className="px-3 py-2 text-right">Opening</th>
                <th className="px-3 py-2 text-right">In-House</th>
                <th className="px-3 py-2 text-right">At Job-Work</th>
                <th className="px-3 py-2 text-right">Wastage</th>
                <th className="py-2 pl-3 pr-4 text-right">
                  {canViewFinancials ? "Active Value" : "Status"}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filteredLots.map((lot) => {
                const inHouse = Number(lot.inHouseQty);
                const atJw = Number(lot.atJobWorkQty);
                return (
                  <tr
                    key={lot.id}
                    onClick={() => setSelectedLot(lot)}
                    className="cursor-pointer transition-colors hover:bg-[var(--bg-subtle)]/70"
                  >
                    <td className="py-2.5 pl-4 pr-3 font-mono font-semibold text-[var(--accent)]">
                      {lot.lotCode}
                    </td>
                    <td className="px-3 py-2.5 font-medium text-[var(--text-primary)]">
                      {lot.itemName}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[var(--text-secondary)]">
                      {formatQty(lot.initialQty)} {lot.unit}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[var(--success)]">
                      {formatQty(inHouse)} {lot.unit}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[var(--warning)]">
                      {formatQty(atJw)} {lot.unit}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[var(--danger)]">
                      {formatQty(lot.wastageQty)} {lot.unit}
                    </td>
                    <td className="py-2.5 pl-3 pr-4 text-right font-mono tabular-nums text-[var(--text-primary)]">
                      {canViewFinancials
                        ? formatINR((inHouse + atJw) * Number(lot.unitValue))
                        : lot.status}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* MOVEMENTS LEDGER */}
      {mode === "movements" && (
        <div className="divide-y divide-[var(--border-subtle)] rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          {challans.flatMap((c) =>
            c.lines.map((line) => (
              <div
                key={line.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-[12px] transition-colors hover:bg-[var(--bg-subtle)]/50"
              >
                <div className="flex items-center gap-2.5">
                  {c.direction === "OUTWARD" ? (
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--warning)]" />
                  ) : (
                    <ArrowDownLeft className="h-3.5 w-3.5 shrink-0 text-[var(--success)]" />
                  )}
                  <div>
                    <p className="font-medium text-[var(--text-primary)]">
                      <span className="font-mono font-semibold text-[var(--accent)]">
                        {line.lot.lotCode}
                      </span>{" "}
                      ·{" "}
                      {c.direction === "OUTWARD"
                        ? `Dispatched ${formatQty(line.sentQty)} ${line.lot.unit} to ${c.party.name}`
                        : `Received ${formatQty(line.receivedQty)} ${line.lot.unit} from ${c.party.name}`}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      Challan {c.challanNo} ·{" "}
                      {new Date(c.challanDate).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
                  {c.direction === "OUTWARD"
                    ? `Open Bal: ${formatQty(line.balanceQty)} ${line.lot.unit}`
                    : `Waste: ${formatQty(line.wastageQty)} ${line.lot.unit}`}
                </span>
              </div>
            )),
          )}
        </div>
      )}

      {/* LOT DETAIL DRAWER */}
      {selectedLot && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="flex h-full w-full max-w-lg flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
              <div>
                <h2 className="font-mono text-[15px] font-semibold text-[var(--text-primary)]">
                  {selectedLot.lotCode}
                </h2>
                <p className="text-[12px] text-[var(--text-muted)]">
                  {selectedLot.itemName} · HSN {selectedLot.hsnCode || "N/A"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLot(null)}
                className="rounded-[6px] p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4 text-[12px]">
              <div className="grid grid-cols-2 gap-3 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 font-mono tabular-nums">
                <div>
                  <span className="block font-sans text-[10px] text-[var(--text-muted)]">
                    Opening Quantity
                  </span>
                  <span className="text-[14px] font-semibold text-[var(--text-primary)]">
                    {formatQty(selectedLot.initialQty)} {selectedLot.unit}
                  </span>
                </div>
                <div>
                  <span className="block font-sans text-[10px] text-[var(--text-muted)]">
                    In-House Available
                  </span>
                  <span className="text-[14px] font-semibold text-[var(--success)]">
                    {formatQty(selectedLot.inHouseQty)} {selectedLot.unit}
                  </span>
                </div>
                <div>
                  <span className="block font-sans text-[10px] text-[var(--text-muted)]">
                    At Job-Workers
                  </span>
                  <span className="text-[14px] font-semibold text-[var(--warning)]">
                    {formatQty(selectedLot.atJobWorkQty)} {selectedLot.unit}
                  </span>
                </div>
                <div>
                  <span className="block font-sans text-[10px] text-[var(--text-muted)]">
                    Cumulative Wastage
                  </span>
                  <span className="text-[14px] font-semibold text-[var(--danger)]">
                    {formatQty(selectedLot.wastageQty)} {selectedLot.unit}
                  </span>
                </div>
              </div>

              <div>
                <h3 className="text-[11px] font-medium uppercase tracking-[0.05em] text-[var(--text-muted)]">
                  Associated Challans ({lotMovements.length})
                </h3>
                <div className="mt-2 divide-y divide-[var(--border-subtle)] rounded-[6px] border border-[var(--border-subtle)]">
                  {lotMovements.length === 0 ? (
                    <p className="p-3 text-[var(--text-muted)]">
                      No outward or inward movements recorded for this lot yet.
                    </p>
                  ) : (
                    lotMovements.map((c) => (
                      <div key={c.id} className="p-3">
                        <div className="flex items-center justify-between font-mono">
                          <span className="font-semibold text-[var(--text-primary)]">
                            {c.challanNo} ({c.direction})
                          </span>
                          <span className="text-[11px] text-[var(--text-muted)]">
                            {new Date(c.challanDate).toLocaleDateString("en-IN")}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                          Processor: {c.party.name}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ADD LOT MODAL */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-md rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-[var(--accent)]" />
                <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
                  Register Raw Material Lot
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateLot} className="mt-4 space-y-3.5 text-[12px]">
              <div>
                <label className="block font-medium text-[var(--text-secondary)]">
                  Lot Code *
                </label>
                <input
                  type="text"
                  required
                  value={lotCode}
                  onChange={(e) => setLotCode(e.target.value)}
                  placeholder="LOT-2026-09"
                  className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-[12px] text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="block font-medium text-[var(--text-secondary)]">
                  Item Description *
                </label>
                <input
                  type="text"
                  required
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder="Grey Cotton Poplin 60x60"
                  className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-[12px] text-[var(--text-primary)]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[var(--text-secondary)]">
                    Unit *
                  </label>
                  <select
                    value={unit}
                    onChange={(e) =>
                      setUnit(e.target.value as "MTR" | "KG" | "PCS" | "ROLL")
                    }
                    className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-[12px] text-[var(--text-primary)]"
                  >
                    <option value="MTR">MTR</option>
                    <option value="KG">KG</option>
                    <option value="PCS">PCS</option>
                    <option value="ROLL">ROLL</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-[var(--text-secondary)]">
                    HSN Code
                  </label>
                  <input
                    type="text"
                    value={hsnCode}
                    onChange={(e) => setHsnCode(e.target.value)}
                    className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-[12px] text-[var(--text-primary)]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[var(--text-secondary)]">
                    Opening Quantity *
                  </label>
                  <input
                    type="number"
                    step="0.001"
                    min="0.001"
                    required
                    value={initialQty}
                    onChange={(e) => setInitialQty(e.target.value)}
                    placeholder="5000"
                    className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-[12px] text-[var(--text-primary)]"
                  />
                </div>
                {canViewFinancials && (
                  <div>
                    <label className="block font-medium text-[var(--text-secondary)]">
                      Rate / Unit (₹) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={unitValue}
                      onChange={(e) => setUnitValue(e.target.value)}
                      placeholder="125"
                      className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-[12px] text-[var(--text-primary)]"
                    />
                  </div>
                )}
              </div>
              <button
                type="submit"
                disabled={creating}
                className="flex w-full items-center justify-center gap-1.5 rounded-[6px] bg-[var(--accent)] px-4 py-2 text-[12px] font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50"
              >
                {creating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}
                Add Material Lot
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

interface WorkersViewProps {
  parties: PartyItem[];
  challans: ChallanItem[];
  initialAddPartyOpen?: boolean;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function WorkersView({
  parties,
  challans,
  initialAddPartyOpen = false,
  onRefresh,
  onToast,
}: WorkersViewProps) {
  const [addOpen, setAddOpen] = useState(initialAddPartyOpen);
  const [name, setName] = useState("");
  const [gstin, setGstin] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [processType, setProcessType] = useState("Dyeing & Finishing");
  const [allowedWastagePct, setAllowedWastagePct] = useState("3.0");
  const [creditDays, setCreditDays] = useState("30");
  const [creating, setCreating] = useState(false);

  async function handleCreateParty(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/app/parties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          gstin,
          phone,
          city,
          processType,
          allowedWastagePct: Number(allowedWastagePct),
          creditDays: Number(creditDays),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error ?? "Failed to create job-worker.");
        return;
      }
      setName("");
      setGstin("");
      setPhone("");
      setCity("");
      setAddOpen(false);
      onToast(`Job-work party ${data.party.name} registered.`);
      await onRefresh();
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[var(--text-primary)]">
            Job Workers
          </h1>
          <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">
            Contracted shrinkage tolerances, GSTIN verification, and active open challan balances
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-[6px] bg-[var(--accent)] px-3 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Job-Worker
        </button>
      </div>

      {/* Directory Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {parties.map((p) => {
          const partyChallans = challans.filter((c) => c.party.id === p.id);
          const openBalance = partyChallans
            .filter((c) => c.direction === "OUTWARD")
            .reduce(
              (sum, c) =>
                sum + c.lines.reduce((s, l) => s + Number(l.balanceQty || 0), 0),
              0,
            );

          return (
            <div
              key={p.id}
              className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
            >
              <div className="flex items-start gap-2.5">
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]">
                  <Building2 className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-[13px] font-semibold text-[var(--text-primary)]">
                    {p.name}
                  </h3>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {p.processType}
                    {p.city ? ` · ${p.city}` : ""}
                  </p>
                </div>
              </div>

              <div className="mt-3.5 grid grid-cols-2 gap-3 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-[12px] tabular-nums">
                <div>
                  <span className="block font-sans text-[10px] text-[var(--text-muted)]">
                    Allowed Wastage
                  </span>
                  <span className="font-semibold text-[var(--text-primary)]">
                    {p.allowedWastagePct}%
                  </span>
                </div>
                <div>
                  <span className="block font-sans text-[10px] text-[var(--text-muted)]">
                    Open Balance
                  </span>
                  <span className="font-semibold text-[var(--warning)]">
                    {formatQty(openBalance)} units
                  </span>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                <span className="font-mono">{p.gstin || "No GSTIN"}</span>
                <span>{partyChallans.length} challans</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* ADD PARTY MODAL */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-md rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[var(--accent)]" />
                <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
                  Register Job-Work Party
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateParty} className="mt-4 space-y-3.5 text-[12px]">
              <div>
                <label className="block font-medium text-[var(--text-secondary)]">
                  Processor / Job-Worker Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Shree Krishna Dyeing Mills"
                  className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-[12px] text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="block font-medium text-[var(--text-secondary)]">
                  Process Stage *
                </label>
                <input
                  type="text"
                  required
                  value={processType}
                  onChange={(e) => setProcessType(e.target.value)}
                  className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-[12px] text-[var(--text-primary)]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[var(--text-secondary)]">
                    Allowed Wastage % *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="50"
                    required
                    value={allowedWastagePct}
                    onChange={(e) => setAllowedWastagePct(e.target.value)}
                    className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-[12px] text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[var(--text-secondary)]">
                    Credit Days
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={creditDays}
                    onChange={(e) => setCreditDays(e.target.value)}
                    className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-[12px] text-[var(--text-primary)]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[var(--text-secondary)]">
                    Party GSTIN
                  </label>
                  <input
                    type="text"
                    maxLength={15}
                    value={gstin}
                    onChange={(e) => setGstin(e.target.value.toUpperCase())}
                    placeholder="24AABCS1429B1Z5"
                    className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-[12px] text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[var(--text-secondary)]">
                    City
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Surat"
                    className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-[12px] text-[var(--text-primary)]"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={creating}
                className="flex w-full items-center justify-center gap-1.5 rounded-[6px] bg-[var(--accent)] px-4 py-2 text-[12px] font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50"
              >
                {creating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}
                Save Job-Work Party
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
