"use client";

import React, { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Bot,
  Building2,
  Loader2,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  UserPlus,
  X,
} from "lucide-react";
import type {
  AuditLogItem,
  ChallanItem,
  DashboardPayload,
  LotItem,
} from "./types";
import type { WorkspaceSectionId } from "./navigation";
import { getAccessibleNavItems } from "./navigation";

interface AssistantViewProps {
  canViewFinancials: boolean;
}

interface ChatTurn {
  role: "user" | "assistant";
  content: string;
  sources?: string[];
}

export function AssistantView({ canViewFinancials }: AssistantViewProps) {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      role: "assistant",
      content:
        "Ask about live job-work balances, material lots, wastage holds, or Section 143 return deadlines. Responses are scoped to your factory tenant and role permissions.",
    },
  ]);

  const suggestedPrompts = canViewFinancials
    ? [
        "Which job-workers currently have pending material?",
        "Which lots have recorded wastage?",
        "Which dispatches are approaching 180 days?",
        "What is the total outstanding debit note value?",
        "Show inward challans on wastage hold.",
      ]
    : [
        "Which job-workers currently have pending material?",
        "Which lots have recorded wastage?",
        "Which dispatches are approaching 180 days?",
        "Show inward challans on wastage hold.",
      ];

  async function askQuestion(q: string) {
    const trimmed = q.trim();
    if (!trimmed || loading) return;

    setMessages((prev) => [...prev, { role: "user", content: trimmed }]);
    setPrompt("");
    setLoading(true);

    try {
      const res = await fetch("/api/app/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: data.error ?? "Unable to answer that query right now.",
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.answer,
          sources: data.sources,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="border-b border-[var(--border-subtle)] pb-4">
        <div className="flex items-center gap-2">
          <h1 className="text-[22px] font-semibold tracking-tight text-[var(--text-primary)]">
            AI Assistant
          </h1>
          <span className="font-mono text-[11px] font-medium text-[var(--accent)]">
            RBAC-Scoped
          </span>
        </div>
        <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">
          Query live inventory balances, job-worker delays, wastage anomalies, and statutory deadlines
        </p>
      </div>

      {/* Suggested Prompts */}
      <div className="flex flex-wrap gap-1.5">
        {suggestedPrompts.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => void askQuestion(s)}
            className="rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[12px] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            {s}
          </button>
        ))}
      </div>

      {/* Thread Surface */}
      <div className="flex min-h-[420px] flex-col justify-between rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="space-y-3 overflow-y-auto p-4">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-2xl rounded-[8px] px-3.5 py-2.5 text-[12px] leading-relaxed ${
                  m.role === "user"
                    ? "bg-[var(--accent)] text-white"
                    : "border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
                }`}
              >
                <div className="whitespace-pre-wrap">{m.content}</div>
                {m.sources && m.sources.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5 border-t border-[var(--border-subtle)] pt-1.5">
                    {m.sources.map((src) => (
                      <span
                        key={src}
                        className="font-mono text-[10px] text-[var(--text-muted)]"
                      >
                        {src}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-[12px] text-[var(--text-muted)]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" />
              Analyzing live tenant ledger...
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void askQuestion(prompt);
          }}
          className="flex items-center gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5"
        >
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask about pending job-work balances, wastage holds, or ITC-04 deadlines..."
            className="flex-1 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[12px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !prompt.trim()}
            className="inline-flex items-center gap-1.5 rounded-[6px] bg-[var(--accent)] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            Ask
          </button>
        </form>
      </div>
    </div>
  );
}

export function InsightsView({
  dash,
  challans,
  lots,
}: {
  dash: DashboardPayload;
  challans: ChallanItem[];
  lots: LotItem[];
}) {
  const holds = challans.filter((c) => c.status === "WASTAGE_HOLD");
  const urgent = dash.agingAlerts.filter((a) => a.daysRemaining180 <= 30);
  const highWasteLots = lots.filter((l) => Number(l.wastageQty) > 0);

  return (
    <div className="space-y-5">
      <div className="border-b border-[var(--border-subtle)] pb-4">
        <h1 className="text-[22px] font-semibold tracking-tight text-[var(--text-primary)]">
          Insights &amp; Anomalies
        </h1>
        <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">
          Automated detection of shrinkage spikes, aging job-work stock, and reconciliation bottlenecks
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center gap-2 text-[var(--danger)]">
            <AlertTriangle className="h-4 w-4" />
            <span className="text-[12px] font-semibold">
              Wastage Tolerance Breaches
            </span>
          </div>
          <p className="mt-2 font-mono text-[22px] font-semibold tabular-nums text-[var(--text-primary)]">
            {holds.length}
          </p>
          <p className="mt-1 text-[12px] text-[var(--text-muted)]">
            Inward challans exceeding contracted party shrinkage limits.
          </p>
        </div>

        <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center gap-2 text-[var(--warning)]">
            <Sparkles className="h-4 w-4" />
            <span className="text-[12px] font-semibold">
              Section 143 Window Risks
            </span>
          </div>
          <p className="mt-2 font-mono text-[22px] font-semibold tabular-nums text-[var(--text-primary)]">
            {urgent.length}
          </p>
          <p className="mt-1 text-[12px] text-[var(--text-muted)]">
            Outward dispatches within 30 days of 180-day return deadline.
          </p>
        </div>

        <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center gap-2 text-[var(--accent)]">
            <Bot className="h-4 w-4" />
            <span className="text-[12px] font-semibold">Lots With Shrinkage</span>
          </div>
          <p className="mt-2 font-mono text-[22px] font-semibold tabular-nums text-[var(--text-primary)]">
            {highWasteLots.length}
          </p>
          <p className="mt-1 text-[12px] text-[var(--text-muted)]">
            Material lots showing non-zero cumulative processing loss.
          </p>
        </div>
      </div>
    </div>
  );
}

interface StaffUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: "FACTORY_ADMIN" | "FLOOR_SUPERVISOR" | "ACCOUNTANT";
  isActive: boolean;
  createdAt: string;
}

export function UsersAdminView({ onToast }: { onToast: (msg: string) => void }) {
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<
    "FLOOR_SUPERVISOR" | "ACCOUNTANT" | "FACTORY_ADMIN"
  >("FLOOR_SUPERVISOR");
  const [creating, setCreating] = useState(false);

  async function loadUsers() {
    setLoading(true);
    try {
      const res = await fetch("/api/app/users");
      const data = await res.json();
      if (res.ok) setUsers(data.users ?? []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadUsers();
  }, []);

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/app/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, password, role }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error ?? "Could not add team user.");
        return;
      }
      setName("");
      setEmail("");
      setPhone("");
      setPassword("");
      onToast(`Team member ${data.user.name} created.`);
      await loadUsers();
    } finally {
      setCreating(false);
    }
  }

  async function toggleUser(user: StaffUser) {
    const res = await fetch("/api/app/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: user.id, isActive: !user.isActive }),
    });
    const data = await res.json();
    if (!res.ok) {
      onToast(data.error ?? "Update failed.");
      return;
    }
    onToast(
      `${user.name} ${!user.isActive ? "activated" : "deactivated"} (session tokens rotated).`,
    );
    await loadUsers();
  }

  return (
    <div className="space-y-5">
      <div className="border-b border-[var(--border-subtle)] pb-4">
        <h1 className="text-[22px] font-semibold tracking-tight text-[var(--text-primary)]">
          Users &amp; Permissions
        </h1>
        <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">
          Manage Factory Admin, Floor Supervisor, and Accountant credentials with session rotation
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <form
          onSubmit={handleCreateUser}
          className="space-y-3 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-[12px] lg:col-span-4"
        >
          <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
            <UserPlus className="h-4 w-4 text-[var(--accent)]" />
            Add Factory Operator
          </div>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full Name"
            className="w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-[12px] text-[var(--text-primary)]"
          />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="operator@factory.in"
            className="w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-[12px] text-[var(--text-primary)]"
          />
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Temporary Password (min 8 chars)"
            className="w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-[12px] text-[var(--text-primary)]"
          />
          <select
            value={role}
            onChange={(e) =>
              setRole(
                e.target.value as
                  | "FLOOR_SUPERVISOR"
                  | "ACCOUNTANT"
                  | "FACTORY_ADMIN",
              )
            }
            className="w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-[12px] text-[var(--text-primary)]"
          >
            <option value="FLOOR_SUPERVISOR">FLOOR_SUPERVISOR (Gate &amp; OCR)</option>
            <option value="ACCOUNTANT">ACCOUNTANT (Debit Notes &amp; GST)</option>
            <option value="FACTORY_ADMIN">FACTORY_ADMIN (Full Access)</option>
          </select>
          <button
            type="submit"
            disabled={creating}
            className="flex w-full items-center justify-center gap-1.5 rounded-[6px] bg-[var(--accent)] px-3 py-2 text-[12px] font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            {creating ? "Creating..." : "Create Staff User"}
          </button>
        </form>

        <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 lg:col-span-8">
          <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-2.5 text-[12px] font-semibold text-[var(--text-primary)]">
            <ShieldCheck className="h-4 w-4 text-[var(--accent)]" />
            Workspace Staff ({users.length})
          </div>

          {loading ? (
            <p className="py-6 text-[12px] text-[var(--text-muted)]">
              Loading team...
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)] text-[12px]">
              {users.map((u) => (
                <div
                  key={u.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                >
                  <div>
                    <p className="font-medium text-[var(--text-primary)]">
                      {u.name}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {u.email} · <span className="font-mono">{u.role}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void toggleUser(u)}
                    className={`rounded-[5px] border px-2.5 py-1 font-mono text-[11px] font-medium ${
                      u.isActive
                        ? "border-emerald-500/25 text-[var(--success)] hover:bg-[var(--success-soft)]"
                        : "border-rose-500/25 text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                    }`}
                  >
                    {u.isActive ? "Active" : "Suspended"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function SettingsAdminView({
  dash,
  onRefresh,
  onToast,
}: {
  dash: DashboardPayload;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [name, setName] = useState(dash.tenant.name);
  const [gstin, setGstin] = useState(dash.tenant.gstin ?? "");
  const [city, setCity] = useState(dash.tenant.city ?? "");
  const [address, setAddress] = useState(dash.tenant.address ?? "");
  const [industryType, setIndustryType] = useState(dash.tenant.industryType);
  const [saving, setSaving] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/app/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, gstin, city, address, industryType }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error ?? "Failed to update settings.");
        return;
      }
      onToast("Factory company profile updated.");
      await onRefresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-5">
      <div className="border-b border-[var(--border-subtle)] pb-4">
        <h1 className="text-[22px] font-semibold tracking-tight text-[var(--text-primary)]">
          Company Settings
        </h1>
        <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">
          Configure principal manufacturer details printed on ITC-04 disclosures and challan headers
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="space-y-4 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-[12px]"
      >
        <div>
          <label className="block font-medium text-[var(--text-secondary)]">
            Legal Factory Name *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-[12px] text-[var(--text-primary)]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block font-medium text-[var(--text-secondary)]">
              Factory GSTIN
            </label>
            <input
              type="text"
              maxLength={15}
              value={gstin}
              onChange={(e) => setGstin(e.target.value.toUpperCase())}
              className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-[12px] text-[var(--text-primary)]"
            />
          </div>
          <div>
            <label className="block font-medium text-[var(--text-secondary)]">
              Industry Sector
            </label>
            <select
              value={industryType}
              onChange={(e) => setIndustryType(e.target.value)}
              className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-[12px] text-[var(--text-primary)]"
            >
              <option value="TEXTILE">TEXTILE</option>
              <option value="ENGINEERING">ENGINEERING</option>
              <option value="PACKAGING">PACKAGING</option>
              <option value="OTHER">OTHER</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block font-medium text-[var(--text-secondary)]">
              City
            </label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-[12px] text-[var(--text-primary)]"
            />
          </div>
          <div>
            <label className="block font-medium text-[var(--text-secondary)]">
              State Code
            </label>
            <input
              type="text"
              disabled
              value={dash.tenant.stateCode}
              className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 font-mono text-[12px] opacity-60"
            />
          </div>
        </div>

        <div>
          <label className="block font-medium text-[var(--text-secondary)]">
            Factory Address
          </label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-[12px] text-[var(--text-primary)]"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-[6px] bg-[var(--accent)] px-3.5 py-2 text-[12px] font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
        >
          <Building2 className="h-3.5 w-3.5" />
          {saving ? "Saving..." : "Save Company Settings"}
        </button>
      </form>
    </div>
  );
}

export function ActivityAuditView({ title }: { title: string }) {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await fetch("/api/app/audit-logs");
        const data = await res.json();
        if (active && res.ok) setLogs(data.logs ?? []);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-5">
      <div className="border-b border-[var(--border-subtle)] pb-4">
        <h1 className="text-[22px] font-semibold tracking-tight text-[var(--text-primary)]">
          {title}
        </h1>
        <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">
          Tenant audit log tracking challans, lot additions, wastage clearances, and compliance actions
        </p>
      </div>

      <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        {loading ? (
          <div className="flex items-center gap-2 p-6 text-[12px] text-[var(--text-muted)]">
            <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
            Loading audit events...
          </div>
        ) : logs.length === 0 ? (
          <p className="p-6 text-[12px] text-[var(--text-muted)]">
            No audit events recorded yet.
          </p>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)] text-[12px]">
            {logs.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 transition-colors hover:bg-[var(--bg-subtle)]/50"
              >
                <div className="flex items-center gap-2">
                  <Activity className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span className="font-mono text-[11px] font-semibold text-[var(--accent)]">
                    {log.action}
                  </span>
                  <span className="text-[var(--text-primary)]">
                    {log.entityType}
                  </span>
                  <span className="text-[var(--text-muted)]">
                    by {log.actorName} ({log.actorRole})
                  </span>
                </div>
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  {new Date(log.createdAt).toLocaleString("en-IN")}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function CommandPaletteModal({
  open,
  onClose,
  role,
  challans,
  lots,
  onNavigate,
  onInspectChallan,
}: {
  open: boolean;
  onClose: () => void;
  role: string;
  challans: ChallanItem[];
  lots: LotItem[];
  onNavigate: (section: WorkspaceSectionId) => void;
  onInspectChallan: (challan: ChallanItem) => void;
}) {
  const [query, setQuery] = useState("");

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const navMatches = getAccessibleNavItems(role).filter(
    (item) => !q || item.label.toLowerCase().includes(q),
  );
  const challanMatches = q
    ? challans
        .filter(
          (c) =>
            c.challanNo.toLowerCase().includes(q) ||
            c.party.name.toLowerCase().includes(q),
        )
        .slice(0, 5)
    : [];
  const lotMatches = q
    ? lots
        .filter(
          (l) =>
            l.lotCode.toLowerCase().includes(q) ||
            l.itemName.toLowerCase().includes(q),
        )
        .slice(0, 5)
    : [];

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 p-4 pt-20">
      <div className="w-full max-w-xl overflow-hidden rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl">
        <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] px-4 py-2.5">
          <Search className="h-4 w-4 text-[var(--text-muted)]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to module, challan number, job-worker, or lot code..."
            className="flex-1 bg-transparent text-[12px] text-[var(--text-primary)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 space-y-4 overflow-y-auto p-3.5 text-[12px]">
          {challanMatches.length > 0 && (
            <div>
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.05em] text-[var(--text-muted)]">
                Matching Challans
              </p>
              <div className="space-y-0.5">
                {challanMatches.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      onInspectChallan(c);
                      onClose();
                    }}
                    className="flex w-full items-center justify-between rounded-[6px] px-2.5 py-1.5 text-left hover:bg-[var(--bg-subtle)]"
                  >
                    <span className="font-mono font-semibold text-[var(--text-primary)]">
                      {c.challanNo} — {c.party.name}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {c.direction}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {lotMatches.length > 0 && (
            <div>
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.05em] text-[var(--text-muted)]">
                Matching Material Lots
              </p>
              <div className="space-y-0.5">
                {lotMatches.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => {
                      onNavigate("lots");
                      onClose();
                    }}
                    className="flex w-full items-center justify-between rounded-[6px] px-2.5 py-1.5 text-left hover:bg-[var(--bg-subtle)]"
                  >
                    <span className="font-mono font-semibold text-[var(--text-primary)]">
                      {l.lotCode} — {l.itemName}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--success)]">
                      {l.inHouseQty} {l.unit}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.05em] text-[var(--text-muted)]">
              Workspace Modules
            </p>
            <div className="grid gap-1 sm:grid-cols-2">
              {navMatches.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onNavigate(item.id);
                      onClose();
                    }}
                    className="flex items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-left text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                  >
                    <Icon className="h-3.5 w-3.5 text-[var(--accent)]" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
