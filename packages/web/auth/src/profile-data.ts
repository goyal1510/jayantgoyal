import { queryData } from "./data";
import { profileMetadataFromIdentities } from "./profile";
import "server-only";
import { eq } from "drizzle-orm";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { iamProfiles } from "@jayantgoyal/database/schema";
import { withUserDatabase } from "./database";

type ProfileUpdate = Pick<
  Partial<typeof iamProfiles.$inferInsert>,
  | "first_name"
  | "last_name"
  | "avatar_mode"
  | "avatar_provider"
  | "avatar_storage_path"
  | "avatar_url"
  | "avatar_updated_at"
>;

/** Self-service profile data retains IAM RLS and the caller's verified subject. */
export function readOwnProfile(client: SupabaseClient) {
  return withUserDatabase("auth", client, async (tx, id) => {
    const [profile] = await tx
      .select({
        first_name: iamProfiles.first_name,
        last_name: iamProfiles.last_name,
        avatar_url: iamProfiles.avatar_url,
        avatar_mode: iamProfiles.avatar_mode,
        avatar_storage_path: iamProfiles.avatar_storage_path,
      })
      .from(iamProfiles)
      .where(eq(iamProfiles.user_id, id));
    return profile ?? null;
  });
}

export async function updateOwnProfile(
  client: SupabaseClient,
  values: ProfileUpdate,
) {
  try {
    await withUserDatabase("auth", client, (tx, id) =>
      tx.update(iamProfiles).set(values).where(eq(iamProfiles.user_id, id)),
    );
    return { error: null };
  } catch {
    return { error: { message: "Unable to update profile." } };
  }
}

/**
 * Provider names may prefill an empty profile once. Existing profile names
 * remain authoritative and are never overwritten by a later sign-in.
 */
export async function syncProfileNamesFromIdentities(
  supabase: SupabaseClient,
  user: Pick<User, "id" | "identities">,
) {
  const metadata = profileMetadataFromIdentities(user);
  if (!metadata.firstName && !metadata.lastName) return;

  const { data: profile } = await queryData(supabase, "iam.profiles", {
    select: "first_name, last_name",
    one: "maybe",
    filters: [["user_id", "eq", user.id]],
  });
  if (!profile) return;

  const updates: Record<string, string> = {};
  if (!profile.first_name && metadata.firstName) {
    updates.first_name = metadata.firstName;
  }
  if (!profile.last_name && metadata.lastName) {
    updates.last_name = metadata.lastName;
  }
  if (Object.keys(updates).length === 0) return;

  await queryData(supabase, "iam.profiles", {
    operation: "update",
    values: updates,
    filters: [["user_id", "eq", user.id]],
  });
}
