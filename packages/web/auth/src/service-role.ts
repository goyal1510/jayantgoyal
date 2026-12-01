import "server-only";

import { createClient } from "@supabase/supabase-js";

/**
 * Creates the server-only Supabase client used for operations that must bypass
 * RLS. Authorization checks remain owned by the calling application route.
 */
export function createSupabaseServiceRoleClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!supabaseUrl || !secretKey) {
    throw new Error("Missing Supabase service role configuration.");
  }

  return createClient(supabaseUrl, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
