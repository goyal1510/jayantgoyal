import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { readPolicyStatus } from "./policies";
/** API enforcement mirrors the account review UI; failure to load policies never grants access. */
export async function policyApiGuard(client: SupabaseClient, product: string) {
  const result = await readPolicyStatus(client, product, false);
  if (result.error)
    return Response.json(
      { error: "Current policies are unavailable." },
      { status: 503 },
    );
  if (result.data.pending.length)
    return Response.json(
      {
        error: "Review updated policies before continuing.",
        code: "POLICY_ACCEPTANCE_REQUIRED",
      },
      { status: 428 },
    );
  return null;
}
