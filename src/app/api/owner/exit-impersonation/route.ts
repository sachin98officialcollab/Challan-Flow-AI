import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  signSessionToken,
} from "@/lib/session-token";

export async function POST() {
  try {
    const session = await getSession();
    if (!session || !session.impersonatedBy) {
      return NextResponse.json(
        { error: "Not currently impersonating a tenant." },
        { status: 400 },
      );
    }

    const owner = await prisma.user.findUnique({
      where: { id: session.impersonatedBy },
    });

    if (!owner || !owner.isActive || owner.role !== "PLATFORM_OWNER") {
      return NextResponse.json(
        { error: "Original platform owner account unavailable." },
        { status: 403 },
      );
    }

    await prisma.auditLog.create({
      data: {
        tenantId: session.user.tenantId,
        actorId: owner.id,
        action: "OWNER_IMPERSONATION_EXIT",
        entityType: "User",
        entityId: session.user.id,
        metadata: { ownerEmail: owner.email },
      },
    });

    const token = await signSessionToken({
      sub: owner.id,
      tid: null,
      role: owner.role,
      tv: owner.tokenVersion,
    });

    const response = NextResponse.json({ ok: true, redirectTo: "/owner" });
    response.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    });

    return response;
  } catch (error) {
    console.error("Exit impersonation error:", error);
    return NextResponse.json(
      { error: "Failed to exit impersonation." },
      { status: 500 },
    );
  }
}
