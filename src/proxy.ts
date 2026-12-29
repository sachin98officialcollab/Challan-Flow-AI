import { NextResponse, type NextRequest } from "next/server";
import {
  STATE_CHANGING_METHODS,
  canAccessFactoryPath,
  homeFor,
  isPublicPath,
  isTrustedOrigin,
} from "@/lib/access";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session-token";

function applySecurityHeaders(res: NextResponse): NextResponse {
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("Permissions-Policy", "camera=(self), microphone=(), geolocation=()");
  if (process.env.NODE_ENV === "production") {
    res.headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
  }
  return res;
}

function jsonError(status: number, code: string, message: string): NextResponse {
  return applySecurityHeaders(NextResponse.json({ error: { code, message } }, { status }));
}

function redirectTo(req: NextRequest, pathname: string, search = ""): NextResponse {
  const url = req.nextUrl.clone();
  url.pathname = pathname;
  url.search = search;
  return applySecurityHeaders(NextResponse.redirect(url));
}

export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const isApi = pathname.startsWith("/api/");

  // 1. CSRF: Origin validation on every state-changing API call.
  if (isApi && STATE_CHANGING_METHODS.has(req.method.toUpperCase())) {
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    if (!isTrustedOrigin(req.headers.get("origin"), host, process.env.APP_ORIGIN)) {
      return jsonError(403, "CSRF_ORIGIN_MISMATCH", "Cross-site request blocked.");
    }
  }

  // 2. Session signature + expiry.
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const claims = token ? await verifySessionToken(token) : null;

  // 3. Public routes.
  if (isPublicPath(pathname)) {
    if (claims && (pathname === "/login" || pathname === "/register")) {
      return redirectTo(req, homeFor(claims.role));
    }
    const res = NextResponse.next();
    if (token && !claims && !isApi) res.cookies.delete(SESSION_COOKIE);
    return applySecurityHeaders(res);
  }

  const isOwnerArea =
    pathname === "/owner" ||
    pathname.startsWith("/owner/") ||
    pathname === "/super-admin" ||
    pathname.startsWith("/super-admin/");
  const isOwnerApi =
    pathname.startsWith("/api/owner") || pathname.startsWith("/api/super-admin");
  const isAppArea =
    pathname === "/app" ||
    pathname.startsWith("/app/") ||
    pathname === "/factory" ||
    pathname.startsWith("/factory/");
  const protectedArea = isApi || isOwnerArea || isAppArea;

  if (!protectedArea) return applySecurityHeaders(NextResponse.next());

  // 4. Authentication required beyond this point.
  if (!claims) {
    if (isApi) {
      const res = jsonError(401, "UNAUTHENTICATED", "Please sign in to continue.");
      if (token) res.cookies.delete(SESSION_COOKIE);
      return res;
    }
    const res = redirectTo(req, "/login", `?next=${encodeURIComponent(pathname + search)}`);
    if (token) res.cookies.delete(SESSION_COOKIE);
    return res;
  }

  // 5. Portal isolation (DB-backed tenant & impersonation validation runs in src/lib/guard.ts).
  const isPlatformOwner = claims.role === "PLATFORM_OWNER";
  const isExitingImpersonation =
    pathname === "/api/owner/exit-impersonation" && Boolean(claims.imp);

  if (isOwnerApi || isOwnerArea) {
    if (!isPlatformOwner && !isExitingImpersonation) {
      return isApi
        ? jsonError(403, "FORBIDDEN", "Platform admin only.")
        : redirectTo(req, homeFor(claims.role));
    }
    return applySecurityHeaders(NextResponse.next());
  }

  if (isAppArea) {
    if (!isPlatformOwner && !canAccessFactoryPath(claims.role, pathname)) {
      return redirectTo(req, "/app", "?denied=1");
    }
    return applySecurityHeaders(NextResponse.next());
  }

  return applySecurityHeaders(NextResponse.next());
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map|txt|xml|woff2?)$).*)",
  ],
};
