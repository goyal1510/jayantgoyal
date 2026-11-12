import { NextResponse } from "next/server";
import { buildAuthMfaUrl } from "@jayantgoyal/web-auth/entry";
import type { ProxyContext } from "./types";

/** Block account access until the session meets the user's MFA requirement. */
export async function mfaMiddleware(
  ctx: ProxyContext,
): Promise<NextResponse | null> {
  if (!ctx.isAuthed || ctx.mfaStatus === "ready") return null;
  if (ctx.pathname === "/api/policies") return null;

  if (ctx.mfaStatus !== "required") {
    return NextResponse.json(
      { error: "Unable to verify session assurance. Try again." },
      { status: 503 },
    );
  }

  if (ctx.pathname.startsWith("/api/")) {
    return NextResponse.json(
      { error: "MFA verification required." },
      { status: 403 },
    );
  }

  return NextResponse.redirect(
    buildAuthMfaUrl({
      requestUrl: ctx.request.url,
      requestHeaders: ctx.request.headers,
      returnPath: `${ctx.pathname}${ctx.request.nextUrl.search}`,
    }),
  );
}
