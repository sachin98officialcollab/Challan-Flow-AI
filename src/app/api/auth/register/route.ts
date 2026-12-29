import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { IndustryType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  signSessionToken,
} from "@/lib/session-token";

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const companyName = String(body.companyName ?? "").trim();
    const gstinRaw = String(body.gstin ?? "").trim().toUpperCase();
    const stateCodeInput = String(body.stateCode ?? "").trim();
    const city = String(body.city ?? "").trim() || null;
    const address = String(body.address ?? "").trim() || null;
    const industryRaw = String(body.industryType ?? "TEXTILE").toUpperCase();

    const adminName = String(body.adminName ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const phone = String(body.phone ?? "").trim() || null;
    const password = String(body.password ?? "");

    if (!companyName || !adminName || !email || !password) {
      return NextResponse.json(
        { error: "Company name, admin name, email, and password are required." },
        { status: 400 },
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters long." },
        { status: 400 },
      );
    }

    if (gstinRaw && !GSTIN_REGEX.test(gstinRaw)) {
      return NextResponse.json(
        { error: "Invalid 15-character GSTIN format." },
        { status: 400 },
      );
    }

    const stateCode = gstinRaw ? gstinRaw.slice(0, 2) : stateCodeInput;
    if (!/^[0-9]{2}$/.test(stateCode)) {
      return NextResponse.json(
        { error: "Valid 2-digit GST state code is required (e.g., 24 for Gujarat)." },
        { status: 400 },
      );
    }

    const validIndustries: IndustryType[] = [
      "TEXTILE",
      "ENGINEERING",
      "PACKAGING",
      "OTHER",
    ];
    const industryType: IndustryType = validIndustries.includes(
      industryRaw as IndustryType,
    )
      ? (industryRaw as IndustryType)
      : "OTHER";

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 },
      );
    }

    if (gstinRaw) {
      const existingTenant = await prisma.tenant.findUnique({
        where: { gstin: gstinRaw },
      });
      if (existingTenant) {
        return NextResponse.json(
          { error: "A factory workspace with this GSTIN is already registered." },
          { status: 409 },
        );
      }
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const { tenant, user } = await prisma.$transaction(async (tx) => {
      const createdTenant = await tx.tenant.create({
        data: {
          name: companyName,
          gstin: gstinRaw || null,
          stateCode,
          city,
          address,
          industryType,
          planTier: "STARTER",
          status: "PENDING",
        },
      });

      const createdUser = await tx.user.create({
        data: {
          tenantId: createdTenant.id,
          name: adminName,
          email,
          phone,
          passwordHash,
          role: "FACTORY_ADMIN",
          isActive: true,
        },
      });

      await tx.auditLog.create({
        data: {
          tenantId: createdTenant.id,
          actorId: createdUser.id,
          action: "TENANT_REGISTERED",
          entityType: "Tenant",
          entityId: createdTenant.id,
          metadata: {
            companyName: createdTenant.name,
            gstin: createdTenant.gstin,
            industryType: createdTenant.industryType,
          },
        },
      });

      return { tenant: createdTenant, user: createdUser };
    });

    const token = await signSessionToken({
      sub: user.id,
      tid: tenant.id,
      role: user.role,
      tv: user.tokenVersion,
    });

    const response = NextResponse.json(
      {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          tenantId: tenant.id,
        },
        tenant: {
          id: tenant.id,
          name: tenant.name,
          status: tenant.status,
        },
        redirectTo: "/pending-approval",
      },
      { status: 201 },
    );

    response.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    });

    return response;
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json(
      { error: "Unable to complete registration. Please try again." },
      { status: 500 },
    );
  }
}
