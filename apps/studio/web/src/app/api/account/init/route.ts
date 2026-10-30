import { queryData } from "@jayantgoyal/web-auth/data";
import { NextRequest, NextResponse } from "next/server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  profileDisplayName,
  resolveProfileAvatar,
} from "@jayantgoyal/web-auth/profile";
import { checkProductAccess } from "@jayantgoyal/web-auth/authorization";
import {
  hasAcceptedStudioTerms,
  STUDIO_TERMS_COOKIE,
  STUDIO_TERMS_VERSION,
} from "@/lib/terms";

/**
 * Combined init endpoint — returns profile + terms status in one call.
 * Uses the proxy-verified x-user-id header to skip a redundant getUser() call.
 * Falls back to getUser() if the header is missing (direct API call).
 */
export async function GET(request: NextRequest) {
  const supabase = await createSupabaseServerClient();

  // Trust proxy-verified headers (set by proxy after getUser())
  let userId = request.headers.get("x-user-id");
  let userEmail = request.headers.get("x-user-email") ?? undefined;
  let authUser: Awaited<
    ReturnType<typeof supabase.auth.getUser>
  >["data"]["user"] = null;

  if (!userId) {
    // Fallback: called directly without proxy (e.g., during development)
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error || !user) {
      return NextResponse.json({
        user: null,
        isAuthenticated: false,
        needsAcceptance: false,
      });
    }
    userId = user.id;
    userEmail = user.email;
    authUser = user;
  } else {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    authUser = user;
  }

  const [{ data: profile }, access, termsAccepted] = await Promise.all([
    queryData(supabase, "iam.profiles", {
      select:
        "first_name, last_name, avatar_url, avatar_mode, avatar_storage_path",
      one: "single",
      filters: [["user_id", "eq", userId]],
    }),
    checkProductAccess(supabase, "studio"),
    hasAcceptedStudioTerms(supabase, userId),
  ]);

  if (!profile) {
    return NextResponse.json({
      user: null,
      isAuthenticated: true,
      hasProductAccess: access.allowed,
      needsAcceptance: access.allowed,
    });
  }

  const name = profileDisplayName(profile, "User");
  const avatarUrl = authUser
    ? await resolveProfileAvatar(supabase, authUser, profile)
    : null;

  const res = NextResponse.json({
    user: {
      id: userId,
      name,
      email: userEmail,
      avatarUrl,
    },
    isAuthenticated: true,
    hasProductAccess: access.allowed,
    needsAcceptance: access.allowed && !termsAccepted,
  });

  if (termsAccepted) {
    res.cookies.set(STUDIO_TERMS_COOKIE, STUDIO_TERMS_VERSION, {
      path: "/",
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 365,
    });
  }

  return res;
}
