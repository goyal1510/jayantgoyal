import type { SupabaseClient } from "@supabase/supabase-js";
import { readPolicyStatus } from "@jayantgoyal/web-auth/policies";
/** Database releases, rather than a year-long cookie, determine current acceptance. */
export async function hasAcceptedStudioTerms(supabase: SupabaseClient) {
  const result = await readPolicyStatus(supabase, "studio", false);
  return !result.error && result.data.pending.length === 0;
}
