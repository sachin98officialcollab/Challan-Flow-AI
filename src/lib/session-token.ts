import { SignJWT, jwtVerify } from "jose";
import type { Role } from "@prisma/client";
import { getSessionSecretBytes } from "./env";

export const SESSION_COOKIE = "cf_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days
export const IMPERSONATION_MAX_AGE_SECONDS = 60 * 30; // 30 minutes

export interface SessionClaims {
  sub: string;
  tid: string | null;
  role: Role;
  tv: number;
  imp?: string;
}

export async function signSessionToken(
  claims: SessionClaims,
  maxAgeSeconds: number = SESSION_MAX_AGE_SECONDS,
): Promise<string> {
  return new SignJWT({
    tid: claims.tid,
    role: claims.role,
    tv: claims.tv,
    ...(claims.imp ? { imp: claims.imp } : {}),
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime(`${maxAgeSeconds}s`)
    .sign(getSessionSecretBytes());
}

export async function verifySessionToken(token: string): Promise<SessionClaims | null> {
  try {
    const { payload } = await jwtVerify(token, getSessionSecretBytes(), {
      algorithms: ["HS256"],
    });

    const sub = typeof payload.sub === "string" ? payload.sub : null;
    const tid = typeof payload.tid === "string" || payload.tid === null ? payload.tid : null;
    const role = typeof payload.role === "string" ? (payload.role as Role) : null;
    const tv = typeof payload.tv === "number" ? payload.tv : null;
    const imp = typeof payload.imp === "string" ? payload.imp : undefined;

    if (!sub || !role || tv === null) return null;

    return { sub, tid, role, tv, ...(imp ? { imp } : {}) };
  } catch {
    return null;
  }
}
