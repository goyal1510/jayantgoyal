import "server-only";
import { cache } from "react";
import { eq, sql } from "drizzle-orm";
import { iamProfiles } from "@jayantgoyal/database/schema";
import { withUserDatabase } from "@jayantgoyal/web-auth/database";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/** One live RLS profile/capability snapshot for the layouts in this RSC request.
 * Mutation handlers must keep their own live capability checks.
 */
export const readAdminShell = cache(async () => {
  const client = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (error || !user) return { user: null, profile: null };
  try {
    const profile = await withUserDatabase("admin", client, async (tx, id) => {
      const [row] = await tx
        .select({
          first_name: iamProfiles.first_name,
          last_name: iamProfiles.last_name,
          avatar_url: iamProfiles.avatar_url,
          avatar_mode: iamProfiles.avatar_mode,
          avatar_storage_path: iamProfiles.avatar_storage_path,
          canEnter: sql<boolean>`exists(select 1 from iam.current_capabilities where capability_key='admin.console.enter')`,
          canUpdate: sql<boolean>`exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update')`,
        })
        .from(iamProfiles)
        .where(eq(iamProfiles.user_id, id));
      return row ?? null;
    });
    return { user, profile };
  } catch {
    // Same fail-closed behavior as the separate profile and capability reads.
    return { user, profile: null };
  }
});
