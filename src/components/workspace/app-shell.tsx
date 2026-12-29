"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Bell,
  Building2,
  CheckCircle2,
  ChevronRight,
  Command,
  HelpCircle,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Sun,
  UserCheck,
  X,
} from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import {
  NAV_GROUPS,
  getAccessibleNavItems,
  type WorkspaceSectionId,
} from "./navigation";

export interface ShellNotification {
  id: string;
  title: string;
  description: string;
  severity: "critical" | "warning" | "info";
  targetSection: WorkspaceSectionId;
}

interface AppShellProps {
  tenant: {
    id: string;
    name: string;
    gstin: string | null;
    stateCode: string;
    city: string | null;
    industryType: string;
    planTier: string;
  } | null;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
  } | null;
  impersonatedBy: string | null;
  activeSection: WorkspaceSectionId;
  onSelectSection: (section: WorkspaceSectionId) => void;
  onQuickCreate: (
    action: "OUTWARD" | "INWARD" | "SCANNER" | "LOT" | "PARTY",
  ) => void;
  onOpenCommandPalette: () => void;
  notifications: ShellNotification[];
  onExitImpersonation: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}

export function AppShell({
  tenant,
  user,
  impersonatedBy,
  activeSection,
  onSelectSection,
  onQuickCreate,
  onOpenCommandPalette,
  notifications,
  onExitImpersonation,
  onLogout,
  children,
}: AppShellProps) {
  const { theme, toggleTheme } = useTheme();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const role = user?.role ?? "FLOOR_SUPERVISOR";
  const accessibleItems = useMemo(() => getAccessibleNavItems(role), [role]);
  const activeItem =
    accessibleItems.find((i) => i.id === activeSection) ?? accessibleItems[0];

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenCommandPalette();
      }
      if (e.key === "Escape") {
        setQuickOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
        setHelpOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onOpenCommandPalette]);

  function closeMenus() {
    setQuickOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
  }

  const roleLabel =
    role === "FACTORY_ADMIN"
      ? "Factory Admin"
      : role === "ACCOUNTANT"
        ? "Accountant"
        : "Floor Supervisor";

  const sidebarContent = (isMobile: boolean) => (
    <div className="flex h-full flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      {/* Compact Brand Header */}
      <div className="flex h-[52px] items-center justify-between border-b border-[var(--border-subtle)] px-3.5">
        <button
          type="button"
          onClick={() => {
            onSelectSection("dashboard");
            if (isMobile) setMobileMenuOpen(false);
          }}
          className="flex min-w-0 items-center gap-2 text-left"
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[5px] bg-[var(--accent)] font-mono text-[11px] font-semibold tracking-tight text-white">
            CF
          </span>
          {(!collapsed || isMobile) && (
            <span className="truncate text-[13px] font-semibold tracking-tight text-[var(--text-primary)]">
              ChallanFlow
            </span>
          )}
        </button>

        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="hidden rounded p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] lg:inline-flex"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-3.5 w-3.5" />
            ) : (
              <PanelLeftClose className="h-3.5 w-3.5" />
            )}
          </button>
        )}
      </div>

      {/* Workspace Switcher / Context Strip */}
      {(!collapsed || isMobile) && (
        <div className="border-b border-[var(--border-subtle)] px-3 py-2.5">
          <div className="flex items-center justify-between gap-2 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5">
            <div className="min-w-0">
              <p className="truncate text-[12px] font-medium text-[var(--text-primary)]">
                {tenant?.name ?? "Factory Workspace"}
              </p>
              <p className="truncate font-mono text-[10px] text-[var(--text-muted)]">
                {tenant?.gstin ?? `State ${tenant?.stateCode ?? "24"}`}
              </p>
            </div>
            <span className="shrink-0 font-mono text-[10px] font-medium uppercase text-[var(--text-muted)]">
              {tenant?.planTier ?? "ERP"}
            </span>
          </div>
        </div>
      )}

      {/* Navigation Groups */}
      <nav className="flex-1 space-y-4 overflow-y-auto px-2.5 py-3">
        {NAV_GROUPS.map((group) => {
          const groupItems = accessibleItems.filter((i) => i.group === group);
          if (groupItems.length === 0) return null;

          return (
            <div key={group}>
              {(!collapsed || isMobile) && (
                <p className="mb-1 px-2 text-[10px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
                  {group}
                </p>
              )}
              <div className="space-y-0.5">
                {groupItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectSection(item.id);
                        if (isMobile) setMobileMenuOpen(false);
                      }}
                      title={collapsed && !isMobile ? item.label : undefined}
                      className={`group relative flex w-full items-center gap-2.5 rounded-[6px] px-2 py-1.5 text-[13px] transition-colors ${
                        isActive
                          ? "bg-[var(--bg-subtle)] font-medium text-[var(--text-primary)]"
                          : "font-normal text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]/70 hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {isActive && (
                        <span className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-r bg-[var(--accent)]" />
                      )}
                      <Icon
                        className={`h-[15px] w-[15px] shrink-0 ${
                          isActive
                            ? "text-[var(--accent)]"
                            : "text-[var(--text-muted)] group-hover:text-[var(--text-primary)]"
                        }`}
                      />
                      {(!collapsed || isMobile) && (
                        <>
                          <span className="flex-1 truncate text-left">
                            {item.label}
                          </span>
                          {item.badge && (
                            <span className="font-mono text-[10px] font-medium text-[var(--accent)]">
                              {item.badge}
                            </span>
                          )}
                        </>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Compact User & Sign-out Footer */}
      <div className="border-t border-[var(--border-subtle)] px-2.5 py-2.5">
        <div className="flex items-center justify-between gap-2 rounded-[6px] px-2 py-1.5 hover:bg-[var(--bg-subtle)]/60">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[5px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] font-mono text-[11px] font-semibold text-[var(--text-primary)]">
              {user?.name?.slice(0, 2).toUpperCase() ?? "CF"}
            </span>
            {(!collapsed || isMobile) && (
              <div className="min-w-0">
                <p className="truncate text-[12px] font-medium text-[var(--text-primary)]">
                  {user?.name ?? "Operator"}
                </p>
                <p className="truncate text-[11px] text-[var(--text-muted)]">
                  {roleLabel}
                </p>
              </div>
            )}
          </div>
          {(!collapsed || isMobile) && (
            <button
              type="button"
              onClick={onLogout}
              title="Sign out"
              className="rounded p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--danger)]"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden shrink-0 transition-[width] duration-150 lg:block ${
          collapsed ? "w-[56px]" : "w-[232px]"
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent(false)}</div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-64 max-w-[82vw]">
            {sidebarContent(true)}
          </div>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Platform Owner Impersonation Strip */}
        {impersonatedBy && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/30 bg-amber-500/12 px-4 py-1.5 text-[12px] text-[var(--text-primary)] sm:px-6">
            <span className="flex items-center gap-2 font-medium">
              <UserCheck className="h-3.5 w-3.5 shrink-0 text-[var(--warning)]" />
              Impersonating workspace: <strong>{tenant?.name}</strong>
            </span>
            <button
              type="button"
              onClick={onExitImpersonation}
              className="rounded-[5px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              Exit to Owner Console
            </button>
          </div>
        )}

        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="flex h-[52px] items-center justify-between gap-3 px-4 sm:px-6">
            {/* Left: Mobile Drawer Trigger + Breadcrumbs */}
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-[6px] border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-4 w-4" />
              </button>

              <nav
                aria-label="Breadcrumb"
                className="flex min-w-0 items-center gap-1.5 text-[12px]"
              >
                <span className="hidden truncate text-[var(--text-muted)] sm:inline">
                  {tenant?.name ?? "Workspace"}
                </span>
                <ChevronRight className="hidden h-3 w-3 shrink-0 text-[var(--text-muted)] sm:inline" />
                <span className="hidden truncate capitalize text-[var(--text-muted)] md:inline">
                  {activeItem?.group.toLowerCase()}
                </span>
                <ChevronRight className="hidden h-3 w-3 shrink-0 text-[var(--text-muted)] md:inline" />
                <span className="truncate font-medium text-[var(--text-primary)]">
                  {activeItem?.label ?? "Dashboard"}
                </span>
              </nav>
            </div>

            {/* Right: Search, Quick Create, Alerts, Help, Theme, Profile */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenCommandPalette}
                className="flex items-center gap-2 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[12px] text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              >
                <Search className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Search challans, lots, parties...</span>
                <kbd className="hidden items-center gap-0.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1 py-0.2 font-mono text-[10px] sm:inline-flex">
                  <Command className="h-2.5 w-2.5" />K
                </kbd>
              </button>

              {/* Quick Create Menu */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    closeMenus();
                    setQuickOpen((v) => !v);
                  }}
                  className="inline-flex items-center gap-1 rounded-[6px] bg-[var(--accent)] px-2.5 py-1 text-[12px] font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">New</span>
                </button>

                {quickOpen && (
                  <div className="absolute right-0 mt-1.5 w-52 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 shadow-lg">
                    <button
                      type="button"
                      onClick={() => {
                        closeMenus();
                        onQuickCreate("OUTWARD");
                      }}
                      className="flex w-full items-center justify-between rounded-[5px] px-2.5 py-1.5 text-left text-[12px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                    >
                      <span>Outward Dispatch Challan</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        closeMenus();
                        onQuickCreate("INWARD");
                      }}
                      className="flex w-full items-center justify-between rounded-[5px] px-2.5 py-1.5 text-left text-[12px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                    >
                      <span>Inward Return Receipt</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        closeMenus();
                        onQuickCreate("SCANNER");
                      }}
                      className="flex w-full items-center justify-between rounded-[5px] px-2.5 py-1.5 text-left text-[12px] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                    >
                      <span>Scan Challan (OCR)</span>
                      <span className="font-mono text-[10px] text-[var(--accent)]">
                        PDF/IMG
                      </span>
                    </button>
                    <div className="my-1 border-t border-[var(--border-subtle)]" />
                    <button
                      type="button"
                      onClick={() => {
                        closeMenus();
                        onQuickCreate("LOT");
                      }}
                      className="flex w-full items-center justify-between rounded-[5px] px-2.5 py-1.5 text-left text-[12px] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                    >
                      <span>Register Material Lot</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        closeMenus();
                        onQuickCreate("PARTY");
                      }}
                      className="flex w-full items-center justify-between rounded-[5px] px-2.5 py-1.5 text-left text-[12px] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                    >
                      <span>Add Job-Work Party</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Notifications */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    closeMenus();
                    setNotifOpen((v) => !v);
                  }}
                  className="relative rounded-[6px] border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                  aria-label="Notifications"
                >
                  <Bell className="h-3.5 w-3.5" />
                  {notifications.length > 0 && (
                    <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-[var(--danger)]" />
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-1.5 w-80 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 shadow-lg">
                    <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                      <span className="text-[12px] font-semibold text-[var(--text-primary)]">
                        Operational Alerts ({notifications.length})
                      </span>
                    </div>
                    <div className="mt-2 max-h-72 space-y-1.5 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="flex items-center gap-2 py-3 text-[12px] text-[var(--text-muted)]">
                          <CheckCircle2 className="h-3.5 w-3.5 text-[var(--success)]" />
                          No active alerts or holds.
                        </div>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              closeMenus();
                              onSelectSection(n.targetSection);
                            }}
                            className="flex w-full items-start gap-2 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2 text-left transition-colors hover:bg-[var(--bg-subtle)]"
                          >
                            <AlertTriangle
                              className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                                n.severity === "critical"
                                  ? "text-[var(--danger)]"
                                  : "text-[var(--warning)]"
                              }`}
                            />
                            <div className="min-w-0">
                              <p className="text-[12px] font-medium text-[var(--text-primary)]">
                                {n.title}
                              </p>
                              <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                                {n.description}
                              </p>
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Help */}
              <button
                type="button"
                onClick={() => {
                  closeMenus();
                  setHelpOpen(true);
                }}
                className="hidden rounded-[6px] border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] sm:inline-flex"
                aria-label="Help Center"
                title="GST Section 143 & Ledger Reference"
              >
                <HelpCircle className="h-3.5 w-3.5" />
              </button>

              {/* Theme Switcher */}
              <button
                type="button"
                onClick={toggleTheme}
                className="rounded-[6px] border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                aria-label="Toggle theme"
                title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
              >
                {theme === "dark" ? (
                  <Sun className="h-3.5 w-3.5 text-amber-400" />
                ) : (
                  <Moon className="h-3.5 w-3.5" />
                )}
              </button>

              {/* Profile Menu */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    closeMenus();
                    setProfileOpen((v) => !v);
                  }}
                  className="flex items-center gap-1.5 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-[12px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
                >
                  <span className="flex h-4 w-4 items-center justify-center rounded-[4px] bg-[var(--accent)] font-mono text-[10px] font-semibold text-white">
                    {user?.name?.slice(0, 1).toUpperCase() ?? "U"}
                  </span>
                  <span className="hidden max-w-[110px] truncate md:inline">
                    {user?.name ?? "User"}
                  </span>
                </button>

                {profileOpen && (
                  <div className="absolute right-0 mt-1.5 w-56 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 shadow-lg">
                    <div className="border-b border-[var(--border-subtle)] px-2 py-1.5">
                      <p className="text-[12px] font-semibold text-[var(--text-primary)]">
                        {user?.name}
                      </p>
                      <p className="truncate text-[11px] text-[var(--text-muted)]">
                        {user?.email}
                      </p>
                      <p className="mt-1 font-mono text-[10px] font-medium text-[var(--accent)]">
                        {roleLabel}
                      </p>
                    </div>
                    {role === "FACTORY_ADMIN" && (
                      <button
                        type="button"
                        onClick={() => {
                          closeMenus();
                          onSelectSection("settings");
                        }}
                        className="mt-1 flex w-full items-center gap-2 rounded-[5px] px-2 py-1.5 text-left text-[12px] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                      >
                        <Building2 className="h-3.5 w-3.5" />
                        Company Settings
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        closeMenus();
                        onLogout();
                      }}
                      className="mt-0.5 flex w-full items-center gap-2 rounded-[5px] px-2 py-1.5 text-left text-[12px] text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Main Workspace Container */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-6">
          {children}
        </main>
      </div>

      {/* Reference Modal */}
      {helpOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-md rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
              <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
                Job-Work Ledger &amp; GST Section 143 Reference
              </h3>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 space-y-2.5 text-[12px] leading-relaxed text-[var(--text-secondary)]">
              <p>
                <strong className="font-medium text-[var(--text-primary)]">1. Outward &amp; Inward FIFO Settlement:</strong>{" "}
                Outward dispatches deduct in-house lot stock and open a processor balance. Inward receipts automatically settle open outward lines in FIFO order.
              </p>
              <p>
                <strong className="font-medium text-[var(--text-primary)]">2. Contracted Wastage &amp; Debit Notes:</strong>{" "}
                Shrinkage exceeding the job-worker&apos;s contracted wastage tolerance flags the challan as <span className="font-mono text-[var(--danger)]">WASTAGE_HOLD</span> and generates a Debit Note.
              </p>
              <p>
                <strong className="font-medium text-[var(--text-primary)]">3. Section 143 Return Windows:</strong>{" "}
                Inputs dispatched for job-work must return within 180 days (365 days for moulds/capital goods) for ITC-04 compliance.
              </p>
              <p>
                <strong className="font-medium text-[var(--text-primary)]">4. Quick Navigation:</strong>{" "}
                Press <kbd className="rounded border border-[var(--border-subtle)] px-1 py-0.5 font-mono text-[11px]">⌘K</kbd> or <kbd className="rounded border border-[var(--border-subtle)] px-1 py-0.5 font-mono text-[11px]">Ctrl+K</kbd> to jump to any challan, lot, or module.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
