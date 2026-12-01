import { NextRequest, NextResponse } from "next/server";

import { checkCapability } from "@jayantgoyal/web-auth/authorization";
import { createSupabaseRequestClient } from "@jayantgoyal/web-auth/server";
import { isApplicationHost } from "@jayantgoyal/web-urls";

import { resolveAuthReturnTarget } from "@/lib/auth/returns";

/** Use exact trusted app/Preview origins; never reflect arbitrary credentialed origins. */
function isTrustedOrigin(origin: string, requestOrigin: string) {
  try {
    const url = new URL(origin);
    if (url.origin !== origin) return false;
    if (origin === requestOrigin) return true;
    if (
      url.protocol === "https:" &&
      url.port === "" &&
      (["portfolio", "studio", "admin", "auth"] as const).some((app) =>
        isApplicationHost(app, url.host),
      )
    )
      return true;
    return (
      resolveAuthReturnTarget(`${origin}/`, requestOrigin, "/") === `${origin}/`
    );
  } catch {
    return false;
  }
}

function responseHeaders(request: NextRequest) {
  const headers = new Headers({
    "Cache-Control": "private, no-store",
    Vary: "Origin",
  });
  const origin = request.headers.get("origin");
  if (origin && isTrustedOrigin(origin, request.nextUrl.origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Credentials", "true");
    headers.set("Access-Control-Allow-Methods", "GET, OPTIONS");
  }
  return headers;
}

export function OPTIONS(request: NextRequest) {
  const headers = responseHeaders(request);
  const allowed =
    !request.headers.has("origin") ||
    headers.has("Access-Control-Allow-Origin");
  return new NextResponse(null, { status: allowed ? 204 : 403, headers });
}

/** Read only account-menu navigation visibility; destination apps retain all authorization gates. */
export async function GET(request: NextRequest) {
  const headers = responseHeaders(request);
  if (
    request.headers.has("origin") &&
    !headers.has("Access-Control-Allow-Origin")
  ) {
    return NextResponse.json(
      { error: "Origin not allowed" },
      { status: 403, headers },
    );
  }

  const sessionResponse = new NextResponse(null, { headers });
  const finish = (
    isAuthenticated: boolean,
    hasAdminAccess: boolean,
    status = 200,
  ) => {
    const response = NextResponse.json(
      { isAuthenticated, hasAdminAccess },
      {
        status,
        headers: sessionResponse.headers,
      },
    );
    for (const {
      name,
      value,
      ...options
    } of sessionResponse.cookies.getAll()) {
      response.cookies.set(name, value, options);
    }
    return response;
  };

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!supabaseUrl || !supabasePublishableKey) return finish(false, false, 503);

  try {
    const client = await createSupabaseRequestClient({
      supabaseUrl,
      supabasePublishableKey,
      requestCookies: request.cookies,
      responseCookies: sessionResponse.cookies,
      responseHeaders: sessionResponse.headers,
      hostname: request.nextUrl.hostname,
    });
    const {
      data: { user },
      error,
    } = await client.auth.getUser();
    if (error && error.name !== "AuthSessionMissingError")
      return finish(false, false, 503);
    if (!user || error) return finish(false, false);

    const access = await checkCapability(client, "admin.console.enter");
    return finish(
      true,
      !access.error && access.allowed,
      access.error ? 503 : 200,
    );
  } catch {
    return finish(false, false, 503);
  }
}
