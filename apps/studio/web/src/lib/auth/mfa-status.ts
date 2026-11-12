import type { SupabaseClient, User } from "@supabase/supabase-js";

export type StudioMfaStatus = "ready" | "required" | "unavailable";

/** Check session assurance against the factors on a live, server-verified user. */
export async function readStudioMfaStatus(
  supabase: SupabaseClient,
  user: User,
): Promise<StudioMfaStatus> {
  const { data, error } =
    await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (error || !data) return "unavailable";
  if (data.currentLevel === "aal2") return "ready";
  if (data.currentLevel !== "aal1") return "unavailable";

  return data.nextLevel === "aal2" ||
    user.factors?.some((factor) => factor.status === "verified")
    ? "required"
    : "ready";
}
