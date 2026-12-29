import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePlatformOwner } from "@/lib/guard";
import {
  IMPERSONATION_MAX_AGE_SECONDS,
  SESSION_COOKIE,
  signSessionToken,
} from "@/lib/session-token";

export async function POST(request: Request) {
  const auth = await requirePlatformOwner();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const tenantId = String(body.tenantId ?? "").trim();

    if (!tenantId) {
      return NextResponse.json({ error: "tenantId is required." }, { status: 400 });
    }

    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      include: {
        users: {
          where: { isActive: true },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!tenant) {
      return NextResponse.json({ error: "Tenant not found." }, { status: 404 });
    }

    if (tenant.status !== "ACTIVE") {
      return NextResponse.json(
        { error: "Approve the tenant before entering its workspace." },
        { status: 400 },
      );
    }

    const targetUser =
      tenant.users.find((u) => u.role === "FACTORY_ADMIN") ?? tenant.users[0];

    if (!targetUser) {
      return NextResponse.json(
        { error: "No active user exists in this tenant." },
        { status: 400 },
      );
    }

    await prisma.auditLog.create({
      data: {
        tenantId: tenant.id,
        actorId: auth.session.user.id,
        action: "OWNER_IMPERSONATION_START",
        entityType: "User",
        entityId: targetUser.id,
        metadata: {
          ownerEmail: auth.session.user.email,
          targetEmail: targetUser.email,
          tenantName: tenant.name,
        },
      },
    });

    const token = await signSessionToken(
      {
        sub: targetUser.id,
        tid: tenant.id,
        role: targetUser.role,
        tv: targetUser.tokenVersion,
        imp: auth.session.user.id,
      },
      IMPERSONATION_MAX_AGE_SECONDS,
    );

    const response = NextResponse.json({
      ok: true,
      redirectTo: "/app",
      tenantName: tenant.name,
    });

    response.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: IMPERSONATION_MAX_AGE_SECONDS,
    });

    return response;
  } catch (error) {
    console.error("Impersonation start error:", error);
    return NextResponse.json(
      { error: "Failed to start workspace impersonation." },
      { status: 500 },
    );
  }
}
