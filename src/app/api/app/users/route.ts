import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireTenantSession } from "@/lib/guard";

const ALLOWED_STAFF_ROLES: Role[] = [
  "FACTORY_ADMIN",
  "FLOOR_SUPERVISOR",
  "ACCOUNTANT",
];

export async function GET() {
  const auth = await requireTenantSession(["FACTORY_ADMIN"]);
  if (!auth.ok) return auth.response;

  try {
    const users = await prisma.user.findMany({
      where: { tenantId: auth.session.tenant.id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json({ users });
  } catch (error) {
    console.error("Users GET error:", error);
    return NextResponse.json(
      { error: "Failed to load factory users." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireTenantSession(["FACTORY_ADMIN"]);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const phone = String(body.phone ?? "").trim() || null;
    const password = String(body.password ?? "");
    const roleRaw = String(body.role ?? "FLOOR_SUPERVISOR").toUpperCase();

    if (!name || !email || password.length < 8) {
      return NextResponse.json(
        { error: "Name, valid email, and password (min 8 chars) are required." },
        { status: 400 },
      );
    }

    if (!ALLOWED_STAFF_ROLES.includes(roleRaw as Role)) {
      return NextResponse.json(
        { error: "Invalid staff role." },
        { status: 400 },
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          tenantId: auth.session.tenant.id,
          name,
          email,
          phone,
          passwordHash,
          role: roleRaw as Role,
          isActive: true,
        },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          isActive: true,
          createdAt: true,
        },
      });

      await tx.auditLog.create({
        data: {
          tenantId: auth.session.tenant.id,
          actorId: auth.session.user.id,
          action: "STAFF_USER_CREATED",
          entityType: "User",
          entityId: created.id,
          metadata: { email: created.email, role: created.role },
        },
      });

      return created;
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "P2002"
    ) {
      return NextResponse.json(
        { error: "A user with this email already exists." },
        { status: 409 },
      );
    }
    console.error("Users POST error:", error);
    return NextResponse.json(
      { error: "Failed to create team user." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await requireTenantSession(["FACTORY_ADMIN"]);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const id = String(body.id ?? "").trim();
    const roleRaw = body.role ? String(body.role).toUpperCase() : undefined;
    const isActive =
      typeof body.isActive === "boolean" ? body.isActive : undefined;

    if (!id) {
      return NextResponse.json({ error: "User id required." }, { status: 400 });
    }
    if (id === auth.session.user.id && isActive === false) {
      return NextResponse.json(
        { error: "You cannot deactivate your own active admin account." },
        { status: 400 },
      );
    }
    if (roleRaw && !ALLOWED_STAFF_ROLES.includes(roleRaw as Role)) {
      return NextResponse.json({ error: "Invalid role." }, { status: 400 });
    }

    const target = await prisma.user.findFirst({
      where: { id, tenantId: auth.session.tenant.id },
    });
    if (!target) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id },
        data: {
          ...(roleRaw ? { role: roleRaw as Role } : {}),
          ...(isActive !== undefined ? { isActive } : {}),
          tokenVersion: { increment: 1 },
        },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          isActive: true,
          createdAt: true,
        },
      });

      await tx.auditLog.create({
        data: {
          tenantId: auth.session.tenant.id,
          actorId: auth.session.user.id,
          action: "STAFF_USER_UPDATED",
          entityType: "User",
          entityId: user.id,
          metadata: { role: user.role, isActive: user.isActive },
        },
      });

      return user;
    });

    return NextResponse.json({ user: updated });
  } catch (error) {
    console.error("Users PATCH error:", error);
    return NextResponse.json(
      { error: "Failed to update staff permissions." },
      { status: 500 },
    );
  }
}
