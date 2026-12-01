import { NextRequest, NextResponse } from "next/server";

import { buildAuthMfaUrl } from "@jayantgoyal/web-auth/entry";
import { safeReturnPath } from "@jayantgoyal/web-auth/redirects";
import {
  copyAuthCacheHeaders,
  createSupabaseRequestClient,
} from "@jayantgoyal/web-auth/server";
import { syncProfileNamesFromIdentities } from "@jayantgoyal/web-auth/profile-data";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeReturnPath(searchParams.get("next"));

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabasePublishableKey || !code) {
    return NextResponse.redirect(new URL("/welcome?error=auth", request.url));
  }

  const redirectUrl = new URL(next, request.url);
  const response = NextResponse.redirect(redirectUrl);

  const supabase = await createSupabaseRequestClient({
    supabaseUrl,
    supabasePublishableKey,
    requestCookies: request.cookies,
    responseCookies: response.cookies,
    responseHeaders: response.headers,
    hostname: request.nextUrl.hostname,
  });

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    const errorResponse = NextResponse.redirect(
      new URL("/welcome?error=auth", request.url),
    );
    copyAuthCacheHeaders(response.headers, errorResponse.headers);
    response.cookies.getAll().forEach(({ name, value, ...options }) => {
      errorResponse.cookies.set(name, value, options);
    });
    return errorResponse;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) await syncProfileNamesFromIdentities(supabase, user);

  // Auth owns MFA step-up and returns to the exact Admin destination.
  const mfaResponse = NextResponse.redirect(
    buildAuthMfaUrl({
      requestUrl: request.url,
      requestHeaders: request.headers,
      returnPath: next,
    }),
  );
  response.cookies.getAll().forEach(({ name, value, ...options }) => {
    mfaResponse.cookies.set(name, value, options);
  });
  copyAuthCacheHeaders(response.headers, mfaResponse.headers);
  return mfaResponse;
}
