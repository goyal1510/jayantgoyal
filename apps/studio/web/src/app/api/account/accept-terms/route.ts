import { queryData } from "@jayantgoyal/web-auth/data";
import { NextResponse } from "next/server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { checkProductAccess } from "@jayantgoyal/web-auth/authorization";
import {
  STUDIO_TERMS_COOKIE,
  STUDIO_TERMS_POLICY_KEY,
  STUDIO_TERMS_VERSION,
} from "@/lib/terms";

export async function POST() {
  const supabase = await createSupabaseServerClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const access = await checkProductAccess(supabase, "studio");
  if (!access.allowed) {
    return NextResponse.json(
      { error: "Studio access is not assigned." },
      { status: 403 },
    );
  }

  const { data: policy, error: policyError } = await queryData(
    supabase,
    "iam.policy_versions",
    {
      select: "id",
      one: "single",
      filters: [
        ["product_key", "eq", "studio"],
        ["policy_key", "eq", STUDIO_TERMS_POLICY_KEY],
        ["version", "eq", STUDIO_TERMS_VERSION],
        ["retired_at", "is", null],
      ],
    },
  );

  if (policyError || !policy) {
    return NextResponse.json(
      { error: "The current Studio terms are unavailable." },
      { status: 503 },
    );
  }

  const { error: acceptanceError } = await queryData(
    supabase,
    "iam.policy_acceptances",
    {
      operation: "upsert",
      values: {
        user_id: user.id,
        policy_version_id: policy.id,
        acceptance_source: "web",
      },
      conflict: "user_id,policy_version_id",
      ignoreDuplicates: true,
    },
  );

  if (acceptanceError) {
    return NextResponse.json(
      { error: acceptanceError.message },
      { status: 500 },
    );
  }

  // Set cookie so the proxy can check terms without a DB query on every request
  const res = NextResponse.json({ success: true });
  res.cookies.set(STUDIO_TERMS_COOKIE, STUDIO_TERMS_VERSION, {
    path: "/",
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365, // 1 year
  });
  return res;
}
