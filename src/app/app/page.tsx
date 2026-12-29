"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import {
  AppShell,
  type ShellNotification,
} from "@/components/workspace/app-shell";
import {
  canAccessSection,
  type WorkspaceSectionId,
} from "@/components/workspace/navigation";
import type {
  ChallanItem,
  DashboardPayload,
  DebitNoteItem,
  LotItem,
  PartyItem,
} from "@/components/workspace/types";
import { DashboardView } from "@/components/workspace/dashboard-view";
import { ChallansView } from "@/components/workspace/challans-view";
import { ScannerView } from "@/components/workspace/scanner-view";
import {
  InventoryView,
  WorkersView,
} from "@/components/workspace/inventory-workers-view";
import {
  ComplianceView,
  FinanceView,
} from "@/components/workspace/finance-compliance-view";
import {
  ActivityAuditView,
  AssistantView,
  CommandPaletteModal,
  InsightsView,
  SettingsAdminView,
  UsersAdminView,
} from "@/components/workspace/intelligence-admin-view";

export default function TenantWorkspacePage() {
  const router = useRouter();
  const [activeSection, setActiveSection] =
    useState<WorkspaceSectionId>("dashboard");
  const [dash, setDash] = useState<DashboardPayload | null>(null);
  const [parties, setParties] = useState<PartyItem[]>([]);
  const [lots, setLots] = useState<LotItem[]>([]);
  const [challans, setChallans] = useState<ChallanItem[]>([]);
  const [debitNotes, setDebitNotes] = useState<DebitNoteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [commandOpen, setCommandOpen] = useState(false);

  // Contextual modal/drawer triggers
  const [selectedChallan, setSelectedChallan] = useState<ChallanItem | null>(
    null,
  );
  const [challanModalDirection, setChallanModalDirection] = useState<
    "OUTWARD" | "INWARD"
  >("OUTWARD");
  const [challanModalOpen, setChallanModalOpen] = useState(false);
  const [lotModalOpen, setLotModalOpen] = useState(false);
  const [partyModalOpen, setPartyModalOpen] = useState(false);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  const refreshAll = useCallback(async () => {
    setLoading(true);
    try {
      const dashRes = await fetch("/api/app/dashboard", { cache: "no-store" });
      if (dashRes.status === 401) {
        router.push("/login");
        return;
      }
      const dashData = await dashRes.json();
      if (!dashRes.ok) {
        if (dashData.status === "SUSPENDED") {
          router.push("/suspended");
        } else if (dashData.status === "PENDING") {
          router.push("/pending-approval");
        } else {
          router.push("/owner");
        }
        return;
      }

      setDash(dashData);

      const canFin = Boolean(dashData.canViewFinancials);
      const [partiesRes, lotsRes, challansRes, dnRes] = await Promise.all([
        fetch("/api/app/parties", { cache: "no-store" }),
        fetch("/api/app/lots", { cache: "no-store" }),
        fetch("/api/app/challans", { cache: "no-store" }),
        canFin
          ? fetch("/api/app/debit-notes", { cache: "no-store" })
          : Promise.resolve(null),
      ]);

      const [partiesData, lotsData, challansData, dnData] = await Promise.all([
        partiesRes.json(),
        lotsRes.json(),
        challansRes.json(),
        dnRes ? dnRes.json() : Promise.resolve({ debitNotes: [] }),
      ]);

      setParties(partiesData.parties ?? []);
      setLots(lotsData.lots ?? []);
      setChallans(challansData.challans ?? []);
      setDebitNotes(dnData.debitNotes ?? []);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  function handleSelectSection(next: WorkspaceSectionId) {
    const role = dash?.user.role ?? "FLOOR_SUPERVISOR";
    if (!canAccessSection(role, next)) {
      showToast("Your role does not have permission to access that module.");
      setActiveSection("dashboard");
      return;
    }
    setChallanModalOpen(false);
    setLotModalOpen(false);
    setPartyModalOpen(false);
    setActiveSection(next);
  }

  function handleQuickCreate(
    action: "OUTWARD" | "INWARD" | "SCANNER" | "LOT" | "PARTY",
  ) {
    if (action === "SCANNER") {
      setActiveSection("scanner");
      return;
    }
    if (action === "OUTWARD" || action === "INWARD") {
      setChallanModalDirection(action);
      setChallanModalOpen(true);
      setActiveSection("challans");
      return;
    }
    if (action === "LOT") {
      setLotModalOpen(true);
      setActiveSection("lots");
      return;
    }
    if (action === "PARTY") {
      setPartyModalOpen(true);
      setActiveSection("workers");
    }
  }

  async function handleExitImpersonation() {
    const res = await fetch("/api/owner/exit-impersonation", { method: "POST" });
    const data = await res.json();
    router.push(data.redirectTo || "/owner");
    router.refresh();
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const notifications = useMemo<ShellNotification[]>(() => {
    if (!dash) return [];
    const items: ShellNotification[] = [];

    for (const c of challans.filter((ch) => ch.status === "WASTAGE_HOLD")) {
      items.push({
        id: `hold-${c.id}`,
        title: `Wastage Hold: ${c.challanNo}`,
        description: `${c.party.name} exceeded contracted shrinkage allowance.`,
        severity: "critical",
        targetSection: "challans",
      });
    }

    if (dash.canViewFinancials) {
      for (const a of dash.agingAlerts.filter((al) => al.daysRemaining180 <= 30)) {
        items.push({
          id: `sec143-${a.lineId}`,
          title: `Section 143 Window: ${a.challanNo}`,
          description:
            a.daysRemaining180 < 0
              ? `${a.partyName} is ${Math.abs(a.daysRemaining180)}d past 180-day return window.`
              : `${a.partyName} has ${a.daysRemaining180}d left to return ${a.balanceQty} ${a.unit}.`,
          severity: a.daysRemaining180 < 0 ? "critical" : "warning",
          targetSection: "itc04",
        });
      }
    }

    return items.slice(0, 8);
  }, [dash, challans]);

  if (loading && !dash) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] text-xs text-[var(--text-muted)]">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-indigo-500" />
        Loading ChallanFlow AI Workspace...
      </div>
    );
  }

  if (!dash) return null;

  const role = dash.user.role;
  const effectiveSection: WorkspaceSectionId = canAccessSection(
    role,
    activeSection,
  )
    ? activeSection
    : "dashboard";

  return (
    <>
      <AppShell
        tenant={dash.tenant}
        user={dash.user}
        impersonatedBy={dash.impersonatedBy}
        activeSection={effectiveSection}
        onSelectSection={handleSelectSection}
        onQuickCreate={handleQuickCreate}
        onOpenCommandPalette={() => setCommandOpen(true)}
        notifications={notifications}
        onExitImpersonation={handleExitImpersonation}
        onLogout={handleLogout}
      >
        {effectiveSection === "dashboard" && (
          <DashboardView
            dash={dash}
            lots={lots}
            challans={challans}
            parties={parties}
            debitNotes={debitNotes}
            onNavigate={handleSelectSection}
            onQuickCreate={handleQuickCreate}
            onInspectChallan={(c) => {
              setSelectedChallan(c);
              setActiveSection("challans");
            }}
          />
        )}

        {effectiveSection === "activity" && (
          <ActivityAuditView title="Operational Activity Center" />
        )}

        {effectiveSection === "challans" && (
          <ChallansView
            challans={challans}
            parties={parties}
            lots={lots}
            role={role}
            canViewFinancials={dash.canViewFinancials}
            initialDirection={challanModalDirection}
            initialCreateOpen={challanModalOpen}
            selectedChallan={selectedChallan}
            onSelectChallan={setSelectedChallan}
            onRefresh={refreshAll}
            onToast={showToast}
          />
        )}

        {effectiveSection === "scanner" && (
          <ScannerView
            parties={parties}
            lots={lots}
            canViewFinancials={dash.canViewFinancials}
            onRefresh={refreshAll}
            onToast={showToast}
          />
        )}

        {effectiveSection === "workers" && (
          <WorkersView
            parties={parties}
            challans={challans}
            initialAddPartyOpen={partyModalOpen}
            onRefresh={refreshAll}
            onToast={showToast}
          />
        )}

        {(effectiveSection === "lots" ||
          effectiveSection === "movements" ||
          effectiveSection === "reconciliation") && (
          <InventoryView
            mode={effectiveSection}
            lots={lots}
            challans={challans}
            canViewFinancials={dash.canViewFinancials}
            initialAddLotOpen={lotModalOpen}
            onRefresh={refreshAll}
            onToast={showToast}
          />
        )}

        {(effectiveSection === "debit-notes" ||
          effectiveSection === "charges" ||
          effectiveSection === "financial-reports") && (
          <FinanceView
            mode={effectiveSection}
            debitNotes={debitNotes}
            challans={challans}
            onInspectChallan={(c) => {
              setSelectedChallan(c);
              setActiveSection("challans");
            }}
            onRefresh={refreshAll}
            onToast={showToast}
          />
        )}

        {(effectiveSection === "itc04" ||
          effectiveSection === "gst-reports" ||
          effectiveSection === "deadlines") && (
          <ComplianceView mode={effectiveSection} onToast={showToast} />
        )}

        {effectiveSection === "assistant" && (
          <AssistantView canViewFinancials={dash.canViewFinancials} />
        )}

        {effectiveSection === "insights" && (
          <InsightsView dash={dash} challans={challans} lots={lots} />
        )}

        {effectiveSection === "users" && <UsersAdminView onToast={showToast} />}

        {effectiveSection === "settings" && (
          <SettingsAdminView
            dash={dash}
            onRefresh={refreshAll}
            onToast={showToast}
          />
        )}

        {effectiveSection === "audit-logs" && (
          <ActivityAuditView title="Immutable System & Ledger Audit Logs" />
        )}
      </AppShell>

      <CommandPaletteModal
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        role={role}
        challans={challans}
        lots={lots}
        onNavigate={handleSelectSection}
        onInspectChallan={(c) => {
          setSelectedChallan(c);
          setActiveSection("challans");
        }}
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl border border-indigo-500/40 bg-slate-900 px-4 py-3 text-xs font-medium text-slate-100 shadow-2xl">
          {toast}
        </div>
      )}
    </>
  );
}
