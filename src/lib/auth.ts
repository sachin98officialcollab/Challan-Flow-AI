import { cookies } from "next/headers";
import type { Role, TenantStatus, PlanTier } from "@prisma/client";
import { prisma } from "./prisma";
import { SESSION_COOKIE, verifySessionToken } from "./session-token";

export interface AuthenticatedSession {
  user: {
    id: string;
    name: string;
    email: string;
    role: Role;
    tenantId: string | null;
    tokenVersion: number;
  };
  tenant: {
    id: string;
    name: string;
    gstin: string | null;
    stateCode: string;
    city: string | null;
    industryType: string;
    planTier: PlanTier;
    status: TenantStatus;
  } | null;
  impersonatedBy: string | null;
}

export async function getSession(): Promise<AuthenticatedSession | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE)?.value;
  if (!raw) return null;

  const claims = await verifySessionToken(raw);
  if (!claims) return null;

  const user = await prisma.user.findUnique({
    where: { id: claims.sub },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      tenantId: true,
      tokenVersion: true,
      isActive: true,
      tenant: {
        select: {
          id: true,
          name: true,
          gstin: true,
          stateCode: true,
          city: true,
          industryType: true,
          planTier: true,
          status: true,
        },
      },
    },
  });

  if (!user || !user.isActive || user.tokenVersion !== claims.tv) {
    return null;
  }

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      tenantId: user.tenantId,
      tokenVersion: user.tokenVersion,
    },
    tenant: user.tenant,
    impersonatedBy: claims.imp ?? null,
  };
}
