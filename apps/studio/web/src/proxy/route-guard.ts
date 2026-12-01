import { NextResponse } from "next/server";

import { buildAuthLoginUrl } from "@jayantgoyal/web-auth/entry";

import type { ProxyContext } from "./types";

/**
 * Route guard middleware.
 * Redirect unauthenticated protected requests to the canonical Auth owner.
 */
export async function routeGuardMiddleware(
  ctx: ProxyContext,
): Promise<NextResponse | null> {
  // Unauthenticated on protected route → redirect to welcome
  if (!ctx.isAuthed && !ctx.isPublic) {
    if (ctx.pathname === "/api/spreadsheet") {
      return NextResponse.json(
        { error: "Sign in to save your spreadsheet." },
        { status: 401 },
      );
    }
    return NextResponse.redirect(
      buildAuthLoginUrl({
        requestUrl: ctx.request.url,
        requestHeaders: ctx.request.headers,
        returnPath: `${ctx.pathname}${ctx.request.nextUrl.search}`,
      }),
    );
  }

  if (ctx.isAuthed && !ctx.productAccess && !ctx.isPublic) {
    // A failed IAM lookup is an outage, not proof that membership is missing.
    if (ctx.productAccessError)
      return NextResponse.json(
        { error: "Studio access could not be verified. Please try again." },
        { status: 503 },
      );
    return NextResponse.json(
      { error: "Studio access is not assigned." },
      { status: 403 },
    );
  }

  return null;
}
