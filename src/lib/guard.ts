import { NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import { getSession, type AuthenticatedSession } from "./auth";

export type TenantSession = AuthenticatedSession & {
  user: AuthenticatedSession["user"] & { tenantId: string };
  tenant: NonNullable<AuthenticatedSession["tenant"]>;
};

export async function requirePlatformOwner(): Promise<
  | { ok: true; session: AuthenticatedSession }
  | { ok: false; response: NextResponse }
> {
  const session = await getSession();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  if (session.user.role !== "PLATFORM_OWNER") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Platform owner privileges required." },
        { status: 403 },
      ),
    };
  }
  return { ok: true, session };
}

export async function requireTenantSession(
  allowedRoles?: Role[],
): Promise<
  | { ok: true; session: TenantSession }
  | { ok: false; response: NextResponse }
> {
  const session = await getSession();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  if (!session.user.tenantId || !session.tenant) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "No factory tenant associated with this account." },
        { status: 403 },
      ),
    };
  }

  if (session.tenant.status !== "ACTIVE") {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: `Tenant workspace is ${session.tenant.status}.`,
          status: session.tenant.status,
        },
        { status: 403 },
      ),
    };
  }

  if (allowedRoles && !allowedRoles.includes(session.user.role)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Insufficient role permissions for this action." },
        { status: 403 },
      ),
    };
  }

  return { ok: true, session: session as TenantSession };
}
