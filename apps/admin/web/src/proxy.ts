import { policyApiGuard } from "@jayantgoyal/web-auth/policy-guard";
import { NextResponse, type NextRequest } from "next/server";

import {
  buildAuthLoginUrl,
  buildAuthMfaUrl,
} from "@jayantgoyal/web-auth/entry";
import {
  copyAuthCacheHeaders,
  createSupabaseRequestClient,
} from "@jayantgoyal/web-auth/server";
import { checkCapability } from "@jayantgoyal/web-auth/authorization";

export const config = {
  matcher: [
    "/",
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|webmanifest|pdf|ico)$).*)",
  ],
};

function withAuthState(source: NextResponse, target: NextResponse) {
  source.cookies.getAll().forEach(({ name, value, ...options }) => {
    target.cookies.set(name, value, options);
  });
  copyAuthCacheHeaders(source.headers, target.headers);
  return target;
}

export default async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  if (pathname === "/welcome") {
    return NextResponse.redirect(
      buildAuthLoginUrl({
        requestUrl: request.url,
        requestHeaders: request.headers,
        returnPath: request.nextUrl.searchParams.get("redirect"),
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

  // Skip proxy for static asset files (matcher regex may not catch all cases)
  if (/\.(?:svg|png|jpg|jpeg|gif|webp|webmanifest|pdf|ico)$/i.test(pathname)) {
    return NextResponse.next();
  }

  if (pathname === "/robots.txt") {
    return NextResponse.next();
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  const response = NextResponse.next({ request: { headers: request.headers } });

  // Public paths that don't require authentication
  const publicPaths = ["/unauthorized", "/auth/callback"];

  const isPublic = publicPaths.includes(pathname);

  // If Supabase config is missing, allow public pages and block protected ones.
  if (!supabaseUrl || !supabasePublishableKey) {
    if (isPublic) {
      return response;
    }
    return NextResponse.redirect(
      buildAuthLoginUrl({
        requestUrl: request.url,
        requestHeaders: request.headers,
        returnPath: `${pathname}${request.nextUrl.search}`,
      }),
    );
  }

  const supabase = await createSupabaseRequestClient({
    supabaseUrl,
    supabasePublishableKey,
    requestCookies: request.cookies,
    responseCookies: response.cookies,
    responseHeaders: response.headers,
    hostname: request.nextUrl.hostname,
  });

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  // --- Unauthenticated users ---
  if (userError || !user) {
    response.headers.set("x-auth-status", "anon");
    if (!isPublic) {
      return withAuthState(
        response,
        NextResponse.redirect(
          buildAuthLoginUrl({
            requestUrl: request.url,
            requestHeaders: request.headers,
            returnPath: `${pathname}${request.nextUrl.search}`,
          }),
        ),
      );
    }
    return response;
  }

  // --- Everything below requires authentication ---

  if (pathname === "/auth/callback") return response;

  const { data: assurance, error: assuranceError } =
    await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  const { currentLevel, nextLevel } = assurance ?? {};
  const hasKnownAssurance =
    currentLevel === "aal2" ||
    (currentLevel === "aal1" && (nextLevel === "aal1" || nextLevel === "aal2"));
  if (assuranceError || !hasKnownAssurance) {
    return withAuthState(
      response,
      NextResponse.json(
        { error: "Unable to verify session assurance. Try again." },
        { status: 503, headers: { "Cache-Control": "private, no-store" } },
      ),
    );
  }

  // Use verified factors from the live user as well as the session's next level.
  const needsMfa =
    currentLevel === "aal1" &&
    (nextLevel === "aal2" ||
      user.factors?.some((factor) => factor.status === "verified"));
  if (needsMfa) {
    if (pathname.startsWith("/api/")) {
      return withAuthState(
        response,
        NextResponse.json(
          { error: "MFA verification required." },
          { status: 403 },
        ),
      );
    }

    return withAuthState(
      response,
      NextResponse.redirect(
        buildAuthMfaUrl({
          requestUrl: request.url,
          requestHeaders: request.headers,
          returnPath: `${pathname}${request.nextUrl.search}`,
        }),
      ),
    );
  }

  response.headers.set("x-auth-status", "authed");

  // Admin role check (skip only for the unauthorized page).
  if (!isPublic && pathname !== "/unauthorized") {
    const entryDecision = await checkCapability(
      supabase,
      "admin.console.enter",
    );
    if (!entryDecision.allowed) {
      return withAuthState(
        response,
        NextResponse.redirect(new URL("/unauthorized", request.url)),
      );
    }

    const mutationDecision = await checkCapability(
      supabase,
      "portfolio.content.update",
    );
    response.headers.set(
      "x-user-access",
      mutationDecision.allowed ? "full_access" : "viewer",
    );
  }

  if (pathname.startsWith("/api/") && pathname !== "/api/policies") {
    const blocked = await policyApiGuard(supabase, "admin");
    if (blocked)
      return withAuthState(
        response,
        NextResponse.json(await blocked.json(), { status: blocked.status }),
      );
  }

  return response;
}
