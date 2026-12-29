import type { LucideIcon } from "lucide-react";
import {
  Activity,
  AlertTriangle,
  Bot,
  Building2,
  CalendarClock,
  Camera,
  FileBarChart2,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  GitCompareArrows,
  History,
  Layers,
  LayoutDashboard,
  ReceiptIndianRupee,
  Scale,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";

export type WorkspaceSectionId =
  | "dashboard"
  | "activity"
  | "challans"
  | "scanner"
  | "workers"
  | "lots"
  | "movements"
  | "reconciliation"
  | "debit-notes"
  | "charges"
  | "financial-reports"
  | "itc04"
  | "gst-reports"
  | "deadlines"
  | "assistant"
  | "insights"
  | "users"
  | "settings"
  | "audit-logs";

export type FactoryRole = "FACTORY_ADMIN" | "FLOOR_SUPERVISOR" | "ACCOUNTANT";

export interface NavItem {
  id: WorkspaceSectionId;
  label: string;
  shortLabel?: string;
  group:
    | "OVERVIEW"
    | "OPERATIONS"
    | "INVENTORY"
    | "FINANCE"
    | "COMPLIANCE"
    | "INTELLIGENCE"
    | "ADMINISTRATION";
  icon: LucideIcon;
  allowedRoles: FactoryRole[];
  badge?: string;
}

export const WORKSPACE_NAV_ITEMS: NavItem[] = [
  // OVERVIEW
  {
    id: "dashboard",
    label: "Dashboard",
    group: "OVERVIEW",
    icon: LayoutDashboard,
    allowedRoles: ["FACTORY_ADMIN", "FLOOR_SUPERVISOR", "ACCOUNTANT"],
  },
  {
    id: "activity",
    label: "Activity Center",
    group: "OVERVIEW",
    icon: Activity,
    allowedRoles: ["FACTORY_ADMIN", "FLOOR_SUPERVISOR", "ACCOUNTANT"],
  },

  // OPERATIONS
  {
    id: "challans",
    label: "Challans",
    group: "OPERATIONS",
    icon: FileText,
    allowedRoles: ["FACTORY_ADMIN", "FLOOR_SUPERVISOR", "ACCOUNTANT"],
  },
  {
    id: "scanner",
    label: "AI Scanner",
    group: "OPERATIONS",
    icon: Camera,
    allowedRoles: ["FACTORY_ADMIN", "FLOOR_SUPERVISOR", "ACCOUNTANT"],
    badge: "AI",
  },
  {
    id: "workers",
    label: "Job Workers",
    group: "OPERATIONS",
    icon: Users,
    allowedRoles: ["FACTORY_ADMIN", "FLOOR_SUPERVISOR", "ACCOUNTANT"],
  },

  // INVENTORY
  {
    id: "lots",
    label: "Raw Material Lots",
    group: "INVENTORY",
    icon: Layers,
    allowedRoles: ["FACTORY_ADMIN", "FLOOR_SUPERVISOR", "ACCOUNTANT"],
  },
  {
    id: "movements",
    label: "Stock Movement",
    group: "INVENTORY",
    icon: GitCompareArrows,
    allowedRoles: ["FACTORY_ADMIN", "FLOOR_SUPERVISOR", "ACCOUNTANT"],
  },
  {
    id: "reconciliation",
    label: "Reconciliation",
    group: "INVENTORY",
    icon: Scale,
    allowedRoles: ["FACTORY_ADMIN", "ACCOUNTANT"],
  },

  // FINANCE
  {
    id: "debit-notes",
    label: "Debit Notes",
    group: "FINANCE",
    icon: ReceiptIndianRupee,
    allowedRoles: ["FACTORY_ADMIN", "ACCOUNTANT"],
  },
  {
    id: "charges",
    label: "Job-Work Charges",
    group: "FINANCE",
    icon: Wallet,
    allowedRoles: ["FACTORY_ADMIN", "ACCOUNTANT"],
  },
  {
    id: "financial-reports",
    label: "Financial Reports",
    group: "FINANCE",
    icon: FileBarChart2,
    allowedRoles: ["FACTORY_ADMIN", "ACCOUNTANT"],
  },

  // COMPLIANCE
  {
    id: "itc04",
    label: "ITC-04",
    group: "COMPLIANCE",
    icon: FileCheck2,
    allowedRoles: ["FACTORY_ADMIN", "ACCOUNTANT"],
  },
  {
    id: "gst-reports",
    label: "GST Reports",
    group: "COMPLIANCE",
    icon: FileSpreadsheet,
    allowedRoles: ["FACTORY_ADMIN", "ACCOUNTANT"],
  },
  {
    id: "deadlines",
    label: "Deadline Calendar",
    group: "COMPLIANCE",
    icon: CalendarClock,
    allowedRoles: ["FACTORY_ADMIN", "ACCOUNTANT"],
  },

  // INTELLIGENCE
  {
    id: "assistant",
    label: "AI Assistant",
    group: "INTELLIGENCE",
    icon: Bot,
    allowedRoles: ["FACTORY_ADMIN", "FLOOR_SUPERVISOR", "ACCOUNTANT"],
  },
  {
    id: "insights",
    label: "Insights & Anomalies",
    group: "INTELLIGENCE",
    icon: Sparkles,
    allowedRoles: ["FACTORY_ADMIN", "ACCOUNTANT"],
  },

  // ADMINISTRATION
  {
    id: "users",
    label: "Users & Permissions",
    group: "ADMINISTRATION",
    icon: ShieldCheck,
    allowedRoles: ["FACTORY_ADMIN"],
  },
  {
    id: "settings",
    label: "Company Settings",
    group: "ADMINISTRATION",
    icon: Building2,
    allowedRoles: ["FACTORY_ADMIN"],
  },
  {
    id: "audit-logs",
    label: "Audit Logs",
    group: "ADMINISTRATION",
    icon: History,
    allowedRoles: ["FACTORY_ADMIN"],
  },
];

export const NAV_GROUPS: NavItem["group"][] = [
  "OVERVIEW",
  "OPERATIONS",
  "INVENTORY",
  "FINANCE",
  "COMPLIANCE",
  "INTELLIGENCE",
  "ADMINISTRATION",
];

export function getAccessibleNavItems(role: string): NavItem[] {
  const safeRole = (
    ["FACTORY_ADMIN", "FLOOR_SUPERVISOR", "ACCOUNTANT"].includes(role)
      ? role
      : "FLOOR_SUPERVISOR"
  ) as FactoryRole;
  return WORKSPACE_NAV_ITEMS.filter((item) =>
    item.allowedRoles.includes(safeRole),
  );
}

export function canAccessSection(
  role: string,
  section: WorkspaceSectionId,
): boolean {
  return getAccessibleNavItems(role).some((item) => item.id === section);
}
