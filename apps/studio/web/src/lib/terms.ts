import { queryData } from "@jayantgoyal/web-auth/data";
import type { SupabaseClient } from "@supabase/supabase-js";

export const STUDIO_TERMS_POLICY_KEY = "terms";
export const STUDIO_TERMS_VERSION = "2026-01-26";
export const STUDIO_TERMS_COOKIE = "terms_accepted";

/** Check acceptance of the exact current Studio policy version. */
export async function hasAcceptedStudioTerms(
  supabase: SupabaseClient,
  userId: string,
) {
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

  if (policyError || !policy) return false;

  const { data: acceptance, error } = await queryData(
    supabase,
    "iam.policy_acceptances",
    {
      select: "policy_version_id",
      one: "maybe",
      filters: [
        ["user_id", "eq", userId],
        ["policy_version_id", "eq", policy.id],
      ],
    },
  );

  return !error && Boolean(acceptance);
}
