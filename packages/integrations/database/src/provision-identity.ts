import { sql } from "drizzle-orm";
import type { DatabaseTransaction } from "./rls";

/**
 * Provision only missing defaults for an already verified Supabase identity.
 * DO NOTHING preserves suspensions, revocations and existing profile data.
 * The owning application login has column grants and self-only INSERT RLS;
 * browser roles cannot invoke this provisioning boundary directly.
 */
export async function provisionIdentity(
  tx: DatabaseTransaction,
  subject: string,
) {
  await tx.execute(sql`
    with profile as (
      insert into iam.profiles(user_id)
      values (${subject}::uuid) on conflict(user_id) do nothing
    )
    insert into iam.product_memberships(product_key,user_id)
    values ('auth',${subject}::uuid) on conflict(product_key,user_id) do nothing
  `);
}
