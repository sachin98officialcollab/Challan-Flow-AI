import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session-token";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const raw = cookieStore.get(SESSION_COOKIE)?.value;
    if (!raw) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    const claims = await verifySessionToken(raw);
    if (!claims) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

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
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    return NextResponse.json({
      authenticated: true,
      impersonatedBy: claims.imp ?? null,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        tenantId: user.tenantId,
      },
      tenant: user.tenant,
    });
  } catch (error) {
    console.error("Session check error:", error);
    return NextResponse.json({ authenticated: false }, { status: 500 });
  }
}
