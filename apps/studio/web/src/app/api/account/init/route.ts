import { queryData } from "@jayantgoyal/web-auth/data";
import { NextRequest, NextResponse } from "next/server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  profileDisplayName,
  resolveProfileAvatar,
} from "@jayantgoyal/web-auth/profile";
import { checkProductAccess } from "@jayantgoyal/web-auth/authorization";
import { hasAcceptedStudioTerms } from "@/lib/terms";
import { readStudioMfaStatus } from "@/lib/auth/mfa-status";

const privateResponse = { headers: { "Cache-Control": "private, no-store" } };

/**
 * Returns profile and terms status only after Studio verifies session assurance.
 */
export async function GET(request: NextRequest) {
  const supabase = await createSupabaseServerClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (
    error ||
    !user ||
    request.cookies.get("recovery_mode")?.value === "true" ||
    (await readStudioMfaStatus(supabase, user)) !== "ready"
  ) {
    return NextResponse.json(
      { user: null, isAuthenticated: false, needsAcceptance: false },
      privateResponse,
    );
  }

  const [{ data: profile }, access, termsAccepted] = await Promise.all([
    queryData(supabase, "iam.profiles", {
      select:
        "first_name, last_name, avatar_url, avatar_mode, avatar_storage_path",
      one: "single",
      filters: [["user_id", "eq", user.id]],
    }),
    checkProductAccess(supabase, "studio"),
    hasAcceptedStudioTerms(supabase),
  ]);

  if (!profile) {
    return NextResponse.json(
      {
        user: null,
        isAuthenticated: true,
        hasProductAccess: access.allowed,
        needsAcceptance: access.allowed,
      },
      privateResponse,
    );
  }

  const name = profileDisplayName(profile, "User");
  const avatarUrl = await resolveProfileAvatar(supabase, user, profile);

  return NextResponse.json(
    {
      user: { id: user.id, name, email: user.email, avatarUrl },
      isAuthenticated: true,
      hasProductAccess: access.allowed,
      needsAcceptance: access.allowed && !termsAccepted,
    },
    privateResponse,
  );
}
