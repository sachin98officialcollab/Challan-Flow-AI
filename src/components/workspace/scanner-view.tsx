"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  FileImage,
  Loader2,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { LotItem, PartyItem } from "./types";

interface ScannerLineDraft {
  itemName: string;
  lotCode: string;
  lotId: string;
  unit: "MTR" | "KG" | "PCS" | "ROLL";
  qty: string;
  rate: string;
  warnings: string[];
}

interface ScannerViewProps {
  parties: PartyItem[];
  lots: LotItem[];
  canViewFinancials: boolean;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function ScannerView({
  parties,
  lots,
  canViewFinancials,
  onRefresh,
  onToast,
}: ScannerViewProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileType, setFileType] = useState<string>("");
  const [scanError, setScanError] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [scanning, setScanning] = useState(false);
  const [posting, setPosting] = useState(false);

  // Extracted & Editable Form State
  const [hasExtraction, setHasExtraction] = useState(false);
  const [confidence, setConfidence] = useState<number>(0);
  const [requiresManualReview, setRequiresManualReview] = useState(false);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [humanConfirmed, setHumanConfirmed] = useState(false);

  const [direction, setDirection] = useState<"OUTWARD" | "INWARD">("OUTWARD");
  const [partyId, setPartyId] = useState<string>(parties[0]?.id ?? "");
  const [challanNo, setChallanNo] = useState("");
  const [challanDate, setChallanDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [vehicleNo, setVehicleNo] = useState("");
  const [ewayBillNo, setEwayBillNo] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<ScannerLineDraft[]>([]);

  async function processFile(file: File) {
    if (file.size > 10 * 1024 * 1024) {
      const msg = "File must be smaller than 10 MB.";
      setScanError(msg);
      onToast(msg);
      return;
    }

    setFileName(file.name);
    setFileType(
      file.type ||
        (file.name.toLowerCase().endsWith(".pdf")
          ? "application/pdf"
          : "image/jpeg"),
    );
    setScanError(null);
    const localUrl = URL.createObjectURL(file);
    setPreviewUrl(localUrl);
    setScanning(true);
    setHumanConfirmed(false);

    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/app/challans/ocr", {
        method: "POST",
        body: formData,
      });

      const rawText = await res.text();
      let data: any = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        throw new Error(
          `Server returned non-JSON response (HTTP ${res.status}). Check file size or server logs.`,
        );
      }

      if (!res.ok) {
        const errMsg =
          data.error ?? `Document OCR failed (HTTP ${res.status}).`;
        setScanError(errMsg);
        onToast(errMsg);
        return;
      }

      const ext = data.extracted;
      const val = data.validation;

      setHasExtraction(true);
      setConfidence(Math.round((ext.confidence ?? 0.8) * 100));
      setRequiresManualReview(Boolean(val.requiresManualReview));
      setWarnings(Array.isArray(val.warnings) ? val.warnings : []);

      if (ext.direction === "OUTWARD" || ext.direction === "INWARD") {
        setDirection(ext.direction);
      }
      if (val.matchedPartyId) {
        setPartyId(val.matchedPartyId);
      } else if (parties[0]?.id) {
        setPartyId(parties[0].id);
      }
      setChallanNo(ext.challanNo ?? "");
      if (ext.challanDate) setChallanDate(ext.challanDate);
      setVehicleNo(ext.vehicleNo ?? "");
      setEwayBillNo(ext.ewayBillNo ?? "");
      setNotes(ext.notes ?? "");

      const mappedLines: ScannerLineDraft[] = (ext.lines ?? []).map(
        (l: {
          itemName?: string;
          lotCode?: string | null;
          matchedLotId?: string | null;
          unit?: "MTR" | "KG" | "PCS" | "ROLL";
          qty?: number;
          rate?: number;
          warnings?: string[];
        }) => ({
          itemName: l.itemName ?? "",
          lotCode: l.lotCode ?? "",
          lotId: l.matchedLotId ?? lots[0]?.id ?? "",
          unit: l.unit ?? "MTR",
          qty: l.qty ? String(l.qty) : "",
          rate: l.rate ? String(l.rate) : "0",
          warnings: l.warnings ?? [],
        }),
      );

      setLines(
        mappedLines.length > 0
          ? mappedLines
          : [
              {
                itemName: "",
                lotCode: "",
                lotId: lots[0]?.id ?? "",
                unit: "MTR",
                qty: "",
                rate: "0",
                warnings: [],
              },
            ],
      );

      onToast("Document extraction complete. Review fields before posting.");
    } catch (err) {
      const errMsg =
        err instanceof Error ? err.message : "Network or OCR error occurred.";
      console.error("OCR upload error:", err);
      setScanError(errMsg);
      onToast(errMsg);
    } finally {
      setScanning(false);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) void processFile(file);
    e.target.value = "";
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) void processFile(file);
  }

  async function handlePostVerifiedChallan(e: React.FormEvent) {
    e.preventDefault();
    if (requiresManualReview && !humanConfirmed) {
      onToast("Confirm the operator verification checkbox before posting.");
      return;
    }
    if (!partyId || !challanNo || lines.length === 0) {
      onToast(
        "Party, challan number, and at least one material line are required.",
      );
      return;
    }

    setPosting(true);
    try {
      const res = await fetch("/api/app/challans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          partyId,
          challanNo,
          challanDate,
          direction,
          vehicleNo,
          ewayBillNo,
          notes,
          aiConfidence: confidence / 100,
          lines: lines.map((l) => ({
            lotId: l.lotId,
            qty: Number(l.qty),
            jobWorkRate: canViewFinancials ? Number(l.rate || 0) : 0,
            gstRate: canViewFinancials ? 5 : 0,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error ?? "Failed to post challan.");
        return;
      }

      onToast(
        data.debitNotes?.length
          ? `Challan posted with WASTAGE HOLD — auto-issued ${data.debitNotes.length} Debit Note(s).`
          : "Verified challan posted to inventory & FIFO ledger.",
      );
      setHasExtraction(false);
      setPreviewUrl(null);
      setFileName(null);
      setFileType("");
      setScanError(null);
      setLines([]);
      await onRefresh();
    } finally {
      setPosting(false);
    }
  }

  const confidenceTone =
    confidence >= 85
      ? {
          label: `${confidence}% match confidence`,
          cls: "text-[var(--success)]",
        }
      : confidence >= 65
        ? {
            label: `${confidence}% · review advised`,
            cls: "text-[var(--warning)]",
          }
        : {
            label: `${confidence}% · manual check required`,
            cls: "text-[var(--danger)]",
          };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[var(--text-primary)]">
            Challan Document Scanner
          </h1>
          <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">
            Extract fields from physical GST challan photos or PDFs, verify party and lot matches, and post to the ledger
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] bg-[var(--accent)] px-3 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[var(--accent-hover)]">
            <Camera className="h-3.5 w-3.5" />
            Upload / Capture Document
            <input
              type="file"
              accept="image/*,application/pdf,.pdf"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {scanError && (
        <div className="flex items-center gap-2 rounded-[6px] border border-rose-500/30 bg-[var(--danger-soft)] px-3.5 py-2.5 text-[12px] text-[var(--danger)]">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{scanError}</span>
        </div>
      )}

      {/* SPLIT DOCUMENT VIEWER + STRUCTURED EXTRACTION */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Source Document Viewer */}
        <section
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className="flex min-h-[460px] flex-col rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:col-span-5"
        >
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-2.5">
            <span className="truncate text-[12px] font-medium text-[var(--text-primary)]">
              {fileName ?? "Source Document"}
            </span>
            {previewUrl && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.75, z - 0.25))}
                  className="rounded-[5px] border border-[var(--border-subtle)] p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                  title="Zoom out"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(2, z + 0.25))}
                  className="rounded-[5px] border border-[var(--border-subtle)] p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                  title="Zoom in"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewUrl(null);
                    setFileName(null);
                    setHasExtraction(false);
                    setZoom(1);
                  }}
                  className="rounded-[5px] border border-[var(--border-subtle)] p-1 text-[var(--text-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                  title="Clear document"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          <div className="relative flex flex-1 items-center justify-center overflow-auto bg-[var(--bg-canvas)] p-4">
            {scanning && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[var(--bg-surface)]/90">
                <Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" />
                <p className="mt-2.5 text-[12px] font-medium text-[var(--text-primary)]">
                  Reading document &amp; matching lots...
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                  Checking party GSTIN, challan fields, and material units
                </p>
              </div>
            )}

            {previewUrl ? (
              fileType === "application/pdf" ? (
                <iframe
                  src={previewUrl}
                  title="Scanned PDF delivery challan"
                  className="h-[500px] w-full rounded-[6px] border border-[var(--border-subtle)] bg-white"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewUrl}
                  alt="Scanned delivery challan"
                  style={{
                    transform: `scale(${zoom})`,
                    transformOrigin: "top center",
                  }}
                  className="max-h-[500px] rounded-[4px] border border-[var(--border-subtle)] object-contain transition-transform"
                />
              )
            ) : (
              <div className="max-w-xs text-center">
                <FileImage className="mx-auto h-6 w-6 text-[var(--text-muted)]" />
                <p className="mt-2 text-[13px] font-medium text-[var(--text-primary)]">
                  Drop challan image or PDF here
                </p>
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                  Supports JPG, PNG, WEBP, or PDF up to 10 MB.
                </p>
                <label className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]">
                  <Upload className="h-3.5 w-3.5" />
                  Select File
                  <input
                    type="file"
                    accept="image/*,application/pdf,.pdf"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              </div>
            )}
          </div>
        </section>

        {/* Right: Structured Extraction & Verification Panel */}
        <section className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-2.5">
            <div>
              <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
                Structured Field Extraction
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Review and edit extracted values before posting to inventory
              </p>
            </div>
            {hasExtraction && (
              <span className={`font-mono text-[11px] font-medium ${confidenceTone.cls}`}>
                {confidenceTone.label}
              </span>
            )}
          </div>

          {!hasExtraction ? (
            <div className="flex min-h-[410px] flex-col items-center justify-center px-4 text-center">
              <ShieldCheck className="h-6 w-6 text-[var(--text-muted)]" />
              <p className="mt-2 text-[13px] font-medium text-[var(--text-primary)]">
                No document extracted yet
              </p>
              <p className="mt-1 max-w-sm text-[12px] text-[var(--text-muted)]">
                Upload a physical challan on the left to populate structured fields for operator review.
              </p>
            </div>
          ) : (
            <form
              onSubmit={handlePostVerifiedChallan}
              className="space-y-4 p-4 text-[12px]"
            >
              {warnings.length > 0 && (
                <div className="rounded-[6px] border border-amber-500/30 bg-[var(--warning-soft)] p-3">
                  <div className="flex items-center gap-1.5 font-medium text-[var(--warning)]">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    Validation Warnings
                  </div>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px] text-[var(--text-secondary)]">
                    {warnings.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block font-medium text-[var(--text-secondary)]">
                    Direction *
                  </label>
                  <select
                    value={direction}
                    onChange={(e) =>
                      setDirection(e.target.value as "OUTWARD" | "INWARD")
                    }
                    className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[12px] text-[var(--text-primary)]"
                  >
                    <option value="OUTWARD">OUTWARD (Dispatch to Job-Work)</option>
                    <option value="INWARD">INWARD (Return Receipt)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-[var(--text-secondary)]">
                    Matched Job-Work Party *
                  </label>
                  <select
                    required
                    value={partyId}
                    onChange={(e) => setPartyId(e.target.value)}
                    className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[12px] text-[var(--text-primary)]"
                  >
                    {parties.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.processType})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className="block font-medium text-[var(--text-secondary)]">
                    Challan No *
                  </label>
                  <input
                    type="text"
                    required
                    value={challanNo}
                    onChange={(e) => setChallanNo(e.target.value)}
                    className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 font-mono text-[12px] text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[var(--text-secondary)]">
                    Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={challanDate}
                    onChange={(e) => setChallanDate(e.target.value)}
                    className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 font-mono text-[12px] text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[var(--text-secondary)]">
                    Vehicle No
                  </label>
                  <input
                    type="text"
                    value={vehicleNo}
                    onChange={(e) => setVehicleNo(e.target.value)}
                    className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 font-mono text-[12px] text-[var(--text-primary)]"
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
                    className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 font-mono text-[12px] text-[var(--text-primary)]"
                  />
                </div>
              </div>

              {/* Extracted Lines */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[var(--text-primary)]">
                    Material Lines ({lines.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setLines((prev) => [
                        ...prev,
                        {
                          itemName: "",
                          lotCode: "",
                          lotId: lots[0]?.id ?? "",
                          unit: "MTR",
                          qty: "",
                          rate: "0",
                          warnings: [],
                        },
                      ])
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent)] hover:underline"
                  >
                    <Plus className="h-3 w-3" />
                    Add Line
                  </button>
                </div>

                <div className="divide-y divide-[var(--border-subtle)] rounded-[6px] border border-[var(--border-subtle)]">
                  {lines.map((line, idx) => (
                    <div
                      key={idx}
                      className="grid gap-2.5 bg-[var(--bg-canvas)] p-3 sm:grid-cols-12"
                    >
                      <div className="sm:col-span-6">
                        <label className="block text-[11px] text-[var(--text-muted)]">
                          Matched Material Lot *
                        </label>
                        <select
                          required
                          value={line.lotId}
                          onChange={(e) =>
                            setLines((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, lotId: e.target.value }
                                  : item,
                              ),
                            )
                          }
                          className="mt-1 w-full rounded-[5px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[12px] text-[var(--text-primary)]"
                        >
                          {lots.map((l) => (
                            <option key={l.id} value={l.id}>
                              {l.lotCode} — {l.itemName} ({l.unit})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-3">
                        <label className="block text-[11px] text-[var(--text-muted)]">
                          Quantity *
                        </label>
                        <input
                          type="number"
                          step="0.001"
                          min="0.001"
                          required
                          value={line.qty}
                          onChange={(e) =>
                            setLines((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, qty: e.target.value } : item,
                              ),
                            )
                          }
                          className="mt-1 w-full rounded-[5px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-mono text-[12px] text-[var(--text-primary)]"
                        />
                      </div>

                      {canViewFinancials && (
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] text-[var(--text-muted)]">
                            Rate (₹)
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            value={line.rate}
                            onChange={(e) =>
                              setLines((prev) =>
                                prev.map((item, i) =>
                                  i === idx
                                    ? { ...item, rate: e.target.value }
                                    : item,
                                ),
                              )
                            }
                            className="mt-1 w-full rounded-[5px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-mono text-[12px] text-[var(--text-primary)]"
                          />
                        </div>
                      )}

                      <div className="flex items-end justify-end sm:col-span-1">
                        {lines.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setLines((prev) =>
                                prev.filter((_, i) => i !== idx),
                              )
                            }
                            className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Mandatory Operator Verification */}
              <label className="flex items-start gap-2 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-[12px]">
                <input
                  type="checkbox"
                  checked={humanConfirmed}
                  onChange={(e) => setHumanConfirmed(e.target.checked)}
                  className="mt-0.5 rounded"
                />
                <span className="text-[var(--text-secondary)]">
                  I have verified the challan number, job-worker party, lot mapping, and quantities against the source document.
                </span>
              </label>

              <button
                type="submit"
                disabled={posting || (requiresManualReview && !humanConfirmed)}
                className="flex w-full items-center justify-center gap-1.5 rounded-[6px] bg-[var(--accent)] px-4 py-2 text-[12px] font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50"
              >
                {posting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Posting Verified Challan...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Confirm &amp; Post Verified Challan
                  </>
                )}
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
