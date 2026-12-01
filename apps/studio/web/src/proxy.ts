import { NextResponse, type NextRequest } from "next/server";

import {
  copyAuthCacheHeaders,
  createSupabaseRequestClient,
} from "@jayantgoyal/web-auth/server";
import {
  hasAuthSessionCookie,
  resolveAuthSessionMode,
} from "@jayantgoyal/web-auth/cookies";
import {
  buildAuthForgotPasswordUrl,
  buildAuthLoginUrl,
  buildAuthMfaUrl,
} from "@jayantgoyal/web-auth/entry";
import { checkProductAccess } from "@jayantgoyal/web-auth/authorization";

import { runMiddleware } from "@/proxy/runner";
import { mfaMiddleware } from "@/proxy/mfa";
import { recoveryMiddleware } from "@/proxy/recovery";
import { termsMiddleware } from "@/proxy/terms";
import { routeGuardMiddleware } from "@/proxy/route-guard";
import type { ProxyContext } from "@/proxy/types";
import { matchesPathOrChild } from "@/lib/seo/config";
import { hasAcceptedStudioTerms } from "@/lib/terms";
import { readStudioMfaStatus } from "@/lib/auth/mfa-status";

export const config = {
  matcher: [
    "/",
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|webmanifest|pdf|ico)$).*)",
  ],
};

/** Zero-cost paths — instant pass-through, no Supabase at all */
const ZERO_COST_PATHS = [
  "/api/contact",
  "/api/resume",
  "/favicon_io/site.webmanifest",
  "/assets/",
  "/sitemap.xml",
  "/robots.txt",
  "/manifest.webmanifest",
  "/twitter-image",
  "/.well-known/",
  "/llms.txt",
];

/** Public pages remain viewable while sign-in is pending. */
const PUBLIC_PAGES = [
  ...(process.env.NODE_ENV === "development" ? ["/spreadsheet-lab"] : []),
  "/",
  "/about",
  "/products",
  "/tools",
  "/blogs",
  "/blog",
  "/terms-conditions",
  "/reset-password",
  "/auth/callback",
];

/** Auth-gated public paths — still public but need auth state for redirect logic */
const AUTH_PUBLIC_PATHS = [
  "/api/account/accept-terms",
  "/api/policies",
  "/api/account/init",
  "/api/tools/usage",
];

const EXACT_MATCH = new Set(["/", "/about", "/terms-conditions"]);

function matchPath(pathname: string, paths: string[]): boolean {
  return paths.some((p) => {
    if (EXACT_MATCH.has(p)) return pathname === p;
    return matchesPathOrChild(pathname, p);
  });
}

function forwardVerifiedRequestHeaders(
  requestHeaders: Headers,
  authResponse: NextResponse,
) {
  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });

  authResponse.cookies.getAll().forEach(({ name, value, ...options }) => {
    response.cookies.set(name, value, options);
  });
  copyAuthCacheHeaders(authResponse.headers, response.headers);

  return response;
}

export default async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  if (pathname === "/spreadsheet-lab" && process.env.NODE_ENV !== "development") {
    return new NextResponse(null, { status: 404 });
  }

  if (pathname === "/welcome") {
    return NextResponse.redirect(
      buildAuthLoginUrl({
        requestUrl: request.url,
        requestHeaders: request.headers,
        returnPath: request.nextUrl.searchParams.get("redirect"),
      }),
    );
  }

  if (pathname === "/forgot-password") {
    return NextResponse.redirect(
      buildAuthForgotPasswordUrl({
        requestUrl: request.url,
        requestHeaders: request.headers,
      }),
    );
  }

  if (pathname === "/mfa-verify") {
    return NextResponse.redirect(
      buildAuthMfaUrl({
        requestUrl: request.url,
        requestHeaders: request.headers,
        returnPath: request.nextUrl.searchParams.get("redirect"),
      }),
    );
  }

  // Static assets — skip entirely
  if (/\.(?:svg|png|jpg|jpeg|gif|webp|webmanifest|pdf|ico)$/i.test(pathname)) {
    return NextResponse.next();
  }

  // Markdown for Agents: when Accept: text/markdown, serve llms.txt
  if (request.headers.get("accept")?.includes("text/markdown")) {
    const res = NextResponse.rewrite(new URL("/llms.txt", request.url));
    res.headers.set("Content-Type", "text/markdown; charset=utf-8");
    return res;
  }

  // Zero-cost paths — instant pass-through
  if (ZERO_COST_PATHS.some((p) => pathname.startsWith(p))) {
    return NextResponse.next();
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const authSessionMode = resolveAuthSessionMode();
  const requestHeaders = new Headers(request.headers);
  // Strip internal headers to prevent client forgery
  requestHeaders.delete("x-user-id");
  requestHeaders.delete("x-user-email");
  requestHeaders.delete("x-pathname");
  requestHeaders.set("x-pathname", pathname);
  const response = NextResponse.next({ request: { headers: requestHeaders } });

  if (!supabaseUrl || !supabasePublishableKey) {
    const isPublic =
      matchPath(pathname, PUBLIC_PAGES) ||
      matchPath(pathname, AUTH_PUBLIC_PATHS);
    if (isPublic) return response;
    return NextResponse.redirect(
      buildAuthLoginUrl({
        requestUrl: request.url,
        requestHeaders: request.headers,
        returnPath: `${pathname}${request.nextUrl.search}`,
      }),
    );
  }

  const isPublicPage = matchPath(pathname, PUBLIC_PAGES);

  if (pathname === "/auth/callback") return response;

  // ──────────────────────────────────────────────────────────────
  // PAGE ROUTES (non-API) — allow unauthenticated access for SEO.
  // Auth gate is handled at the layout level, not the proxy.
  // Skip getUser() entirely when no auth cookie exists.
  // ──────────────────────────────────────────────────────────────
  if (
    !pathname.startsWith("/api/") &&
    !hasAuthSessionCookie({
      supabaseUrl,
      hostname: request.nextUrl.hostname,
      mode: authSessionMode,
      cookies: request.cookies.getAll(),
    })
  ) {
    return response;
  }

  // ──────────────────────────────────────────────────────────────
  // Requests that can carry identity need server verification.
  // ──────────────────────────────────────────────────────────────
  const supabase = await createSupabaseRequestClient({
    supabaseUrl,
    supabasePublishableKey,
    requestCookies: request.cookies,
    responseCookies: response.cookies,
    responseHeaders: response.headers,
    hostname: request.nextUrl.hostname,
    sessionMode: authSessionMode,
  });

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  const verifiedUser = userError ? null : user;
  const isAuthed = Boolean(verifiedUser);
  const mfaStatus = verifiedUser
    ? await readStudioMfaStatus(supabase, verifiedUser)
    : null;
  const readyUser =
    mfaStatus === "ready" &&
    request.cookies.get("recovery_mode")?.value !== "true"
      ? verifiedUser
      : null;

  if (readyUser) {
    requestHeaders.set("x-user-id", readyUser.id);
    if (readyUser.email) requestHeaders.set("x-user-email", readyUser.email);
  }

  const protectedResponse = forwardVerifiedRequestHeaders(
    requestHeaders,
    response,
  );
  if (isPublicPage) return protectedResponse;

  const productDecision = readyUser
    ? await checkProductAccess(supabase, "studio")
    : { allowed: false, error: null };

  // Required releases are live database state; an old consent cookie cannot bypass them.
  const termsAccepted =
    readyUser && pathname.startsWith("/api/") && pathname !== "/api/policies"
      ? await hasAcceptedStudioTerms(supabase)
      : false;

  const isPublic =
    !pathname.startsWith("/api/") || matchPath(pathname, AUTH_PUBLIC_PATHS);

  const ctx: ProxyContext = {
    request,
    response: protectedResponse,
    pathname,
    isAuthed,
    productAccess: productDecision.allowed,
    productAccessError: Boolean(productDecision.error),
    termsAccepted,
    isPublic,
    mfaStatus,
  };

  return runMiddleware(ctx, [
    mfaMiddleware,
    recoveryMiddleware,
    routeGuardMiddleware,
    termsMiddleware,
  ]);
}
