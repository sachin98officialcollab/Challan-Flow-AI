// Edge-safe access-control helpers (no Prisma runtime, no Node APIs). Used by proxy, guard and UI.
import type { Role } from "@prisma/client";

export const ALL_ROLES: readonly Role[] = [
  "PLATFORM_OWNER",
  "FACTORY_ADMIN",
  "FLOOR_SUPERVISOR",
  "ACCOUNTANT",
];

export const FACTORY_ROLES: readonly Role[] = ["FACTORY_ADMIN", "FLOOR_SUPERVISOR", "ACCOUNTANT"];

export const ROLE_GROUPS = {
  /** Owner-only: settings, billing, staff, approving wastage holds. */
  ADMIN: ["FACTORY_ADMIN"],
  /** Anyone allowed to see job-work rates, debit notes, GST reports. */
  FINANCIAL: ["FACTORY_ADMIN", "ACCOUNTANT"],
  /** Gate / dispatch operations: scanning, creating challans. */
  OPERATIONS: ["FACTORY_ADMIN", "FLOOR_SUPERVISOR"],
  /** Every factory-side role. */
  ANY_FACTORY: FACTORY_ROLES,
} as const satisfies Record<string, readonly Role[]>;

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ALL_ROLES as readonly string[]).includes(value);
}

/** Floor supervisors must never see rates, debit notes, GST reports or billing. */
export function canViewFinancials(role: Role): boolean {
  return role === "FACTORY_ADMIN" || role === "ACCOUNTANT";
}

export function homeFor(role: Role): string {
  return role === "PLATFORM_OWNER" ? "/owner" : "/app";
}

const FACTORY_PATH_ACCESS: Record<Exclude<Role, "PLATFORM_OWNER">, readonly string[]> = {
  FACTORY_ADMIN: ["/app", "/factory"],
  FLOOR_SUPERVISOR: [
    "/app",
    "/factory/challans",
    "/factory/lots",
    "/factory/parties",
  ],
  ACCOUNTANT: [
    "/app",
    "/factory/challans",
    "/factory/parties",
    "/factory/wastage",
    "/factory/reports",
  ],
};

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(prefix + "/");
}

/** Page-level RBAC for /app/* and /factory/*. */
export function canAccessFactoryPath(role: Role, pathname: string): boolean {
  if (role === "PLATFORM_OWNER") return false;
  if (pathname === "/app" || pathname === "/factory") return true;
  return FACTORY_PATH_ACCESS[role].some((prefix) => matchesPrefix(pathname, prefix));
}

const PUBLIC_PATHS = new Set<string>([
  "/",
  "/login",
  "/register",
  "/pending-approval",
  "/suspended",
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/logout",
  "/api/auth/me",
]);

export function isPublicPath(pathname: string): boolean {
  const normalized = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  return PUBLIC_PATHS.has(normalized);
}

export const STATE_CHANGING_METHODS: ReadonlySet<string> = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * CSRF defence: a state-changing request must carry an Origin header whose host equals the
 * request host (or the configured APP_ORIGIN). Requests without an Origin header are rejected.
 */
export function isTrustedOrigin(
  origin: string | null,
  hostHeader: string | null,
  configuredOrigin?: string | null,
): boolean {
  if (!origin) return false;
  let parsed: URL;
  try {
    parsed = new URL(origin);
  } catch {
    return false;
  }
  const host = hostHeader ? hostHeader.split(",")[0].trim() : "";
  if (host && parsed.host === host) return true;
  if (configuredOrigin) {
    try {
      if (new URL(configuredOrigin).origin === parsed.origin) return true;
    } catch {
      /* ignore malformed APP_ORIGIN */
    }
  }
  return false;
}
