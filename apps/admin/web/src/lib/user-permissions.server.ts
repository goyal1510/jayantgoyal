import "server-only";
import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  databaseError,
  requireCapability,
  type DatabaseTransaction,
} from "@jayantgoyal/database";
import { runData } from "@jayantgoyal/web-auth/data";
import type {
  OverrideChange,
  UserPermissionRow,
  UserPermissionSnapshot,
} from "./user-permissions";

/** Compute target-specific inheritance without impersonating the target or trusting their session metadata. */
async function snapshot(
  tx: DatabaseTransaction,
  target: string,
): Promise<UserPermissionSnapshot> {
  const [profile] = await tx.execute(
    sql`select user_id from iam.profiles where user_id=${target}::uuid`,
  );
  if (!profile) databaseError("P0002");
  const rows = [
    ...(await tx.execute<UserPermissionRow & Record<string, unknown>>(sql`
    with active_roles as (
      select a.role_key from iam.product_role_assignments a join iam.product_memberships m on m.user_id=a.user_id and m.product_key=a.product_key
      where a.user_id=${target}::uuid and m.status='active' and m.valid_from<=now() and (m.expires_at is null or m.expires_at>now()) and (a.expires_at is null or a.expires_at>now())
      union select a.role_key from iam.workforce_role_assignments a join iam.workforce_memberships m on m.user_id=a.user_id and m.workforce_id=a.workforce_id
      join iam.workforces w on w.id=m.workforce_id where a.user_id=${target}::uuid and m.status='active' and w.status='active' and (m.expires_at is null or m.expires_at>now()) and (a.expires_at is null or a.expires_at>now())
    )
    select c.key,c.product_key,c.resource,c.action,c.description,
      coalesce((select array_agg(distinct r.role_key order by r.role_key) from active_roles r join iam.role_capabilities rc on rc.role_key=r.role_key where rc.capability_key=c.key),array[]::text[]) as role_sources,
      o.effect as override,o.updated_at::text as override_revision,
      exists(select 1 from iam.product_memberships m join iam.profiles p on p.user_id=m.user_id join iam.products product on product.key=m.product_key where m.user_id=${target}::uuid and m.product_key=c.product_key and m.status='active' and m.valid_from<=now() and (m.expires_at is null or m.expires_at>now()) and p.status='active' and product.status='active') as admitted,
      exists(select 1 from iam.access_rules r where r.capability_key=c.key and r.enabled and r.condition='require_mfa') as requires_mfa,
      not exists(select 1 from iam.access_rules r where r.capability_key=c.key and r.enabled and r.condition='utc_hours' and not (extract(hour from (statement_timestamp() at time zone 'UTC'))>=r.start_hour and extract(hour from (statement_timestamp() at time zone 'UTC'))<r.end_hour)) as time_allowed
    from iam.capabilities c left join iam.user_permission_overrides o on o.capability_key=c.key and o.user_id=${target}::uuid
    order by c.product_key,c.resource,c.action`)),
  ];
  return {
    rows,
    revision: createHash("sha256").update(JSON.stringify(rows)).digest("hex"),
  };
}
export function readUserPermissions(client: SupabaseClient, target: string) {
  return runData(
    client,
    async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended('iam-access-control',0))`,
      );
      await requireCapability(tx, "admin.access.read");
      await requireCapability(tx, "admin.users.read");
      return snapshot(tx, target);
    },
    true,
  );
}

/** Apply one user's entire reviewed diff atomically with live authorization, revision checks and audit. */
export function saveUserPermissions(
  client: SupabaseClient,
  input: OverrideChange,
) {
  return runData(
    client,
    async (tx, actor) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended('iam-access-control',0))`,
      );
      await requireCapability(tx, "admin.access.manage");
      await requireCapability(tx, "admin.users.read");
      if (actor === input.user_id) databaseError("42501");
      const current = await snapshot(tx, input.user_id);
      if (current.revision !== input.revision) databaseError("40001");
      for (const change of input.changes) {
        if (
          !current.rows.some((r) => r.key === change.key) ||
          change.key.startsWith("admin.access.") ||
          change.key === "admin.console.enter"
        )
          databaseError("22023");
        if (change.effect === "inherit")
          await tx.execute(
            sql`delete from iam.user_permission_overrides where user_id=${input.user_id}::uuid and capability_key=${change.key}`,
          );
        else
          await tx.execute(
            sql`insert into iam.user_permission_overrides(user_id,capability_key,effect) values(${input.user_id}::uuid,${change.key},${change.effect}) on conflict(user_id,capability_key) do update set effect=excluded.effect,updated_at=clock_timestamp()`,
          );
      }
      await tx.execute(sql`insert into iam.access_audit_events(actor_user_id,target_user_id,action,subject_type,subject_key,source,metadata)
      values(${actor}::uuid,${input.user_id}::uuid,'user_permissions_updated','permission_override',${input.user_id},'admin_web',${JSON.stringify({ changes: input.changes, before: current.rows.filter((r) => input.changes.some((c) => c.key === r.key)).map((r) => ({ key: r.key, effect: r.override ?? "inherit" })) })}::jsonb)`);
      return snapshot(tx, input.user_id);
    },
    true,
  );
}
