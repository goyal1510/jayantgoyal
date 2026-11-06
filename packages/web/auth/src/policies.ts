import "server-only";
import { sql, eq, and, inArray, getTableColumns } from "drizzle-orm";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  iamPolicyVersions as policies,
  iamPolicyAcceptances as acceptances,
} from "@jayantgoyal/database/schema";
import type { DatabaseTransaction } from "@jayantgoyal/database";
import { runData } from "./data";
import { currentPolicyReleases } from "./policy-contract";

/** Publishing and acceptance serialize on the same transaction lock, preventing stale approvals. */
export async function lockPolicies(tx: DatabaseTransaction) {
  await tx.execute(sql`select pg_advisory_xact_lock(71403261)`);
}

export async function policyStatus(
  tx: DatabaseTransaction,
  userId: string,
  product: string,
  includeContent = true,
) {
  const fields = getTableColumns(policies);
  // Proxies read release metadata, never every historical document body.
  const rows = await tx
    .select({ ...fields, content: sql<string>`''` })
    .from(policies)
    .where(inArray(policies.product_key, ["auth", product]));
  const releases = currentPolicyReleases(rows, product);
  if (
    !releases.some(
      (row) => row.product_key === "auth" && row.policy_key === "terms",
    )
  )
    throw new Error("Policies unavailable");
  const accepted = await tx
    .select({ id: acceptances.policy_version_id })
    .from(acceptances)
    .where(eq(acceptances.user_id, userId));
  const ids = new Set(accepted.map((row) => row.id));
  let pending = currentPolicyReleases(
    rows.filter((row) => row.is_required),
    product,
  ).filter((row) => !ids.has(row.id));
  if (includeContent && pending.length)
    pending = await tx
      .select()
      .from(policies)
      .where(
        inArray(
          policies.id,
          pending.map((row) => row.id),
        ),
      );
  return { releases, pending };
}

export function readPolicyStatus(
  client: SupabaseClient,
  product: string,
  includeContent = true,
) {
  return runData(client, (tx, userId) =>
    policyStatus(tx, userId, product, includeContent),
  );
}

/** Only exact reviewed IDs are accepted; a concurrent required release produces a conflict. */
export function acceptPolicyReleases(
  client: SupabaseClient,
  product: string,
  ids: string[],
) {
  return runData(client, async (tx, userId) => {
    await lockPolicies(tx);
    const status = await policyStatus(tx, userId, product, false);
    const pendingIds = status.pending.map((row) => row.id).sort();
    if (JSON.stringify([...new Set(ids)].sort()) !== JSON.stringify(pendingIds))
      return { conflict: true };
    if (ids.length)
      await tx
        .insert(acceptances)
        .values(
          ids.map((id) => ({
            user_id: userId,
            policy_version_id: id,
            acceptance_source: "web",
          })),
        )
        .onConflictDoNothing();
    return { conflict: false };
  });
}

/** Public policy pages expose only the current effective release, never drafts. */
export async function readPublicPolicy(tx: DatabaseTransaction, key: string) {
  const rows = await tx
    .select()
    .from(policies)
    .where(and(eq(policies.product_key, "auth"), eq(policies.policy_key, key)));
  const release =
    currentPolicyReleases(rows, "auth").find((row) => row.policy_key === key) ??
    null;
  return { release };
}
