import "server-only";
import { sql } from "drizzle-orm";
import type { SupabaseClient } from "@supabase/supabase-js";
import { databaseError, requireCapability } from "@jayantgoyal/database";
import { configuredProduct } from "./database";
import { runData } from "./data";

/** Managed product access and audit change atomically under a verified Admin caller.
 * Only the established Admin and Studio roles are assignable. Self-edits are
 * blocked; a supplied revision prevents overwriting another operator’s change.
 */
export function changeProductAccess(
  client: SupabaseClient,
  product: "admin" | "studio",
  operation: "grant" | "revoke",
  args: {
    p_actor_user_id: string;
    p_target_user_id: string;
    p_role_key?: string;
    p_expected_updated_at?: string | null;
  },
) {
  return runData(
    client,
    async (tx, actor) => {
      if (configuredProduct() !== "admin" || actor !== args.p_actor_user_id)
        databaseError("42501");
      const target = args.p_target_user_id;
      if (
        target === actor ||
        !["admin", "studio"].includes(product) ||
        !["grant", "revoke"].includes(operation)
      )
        databaseError("22023");
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended('iam-access-control',0))`,
      );
      if (operation === "grant") {
        const [role] = await tx.execute(
          sql`select key from iam.roles where key=${args.p_role_key ?? ""} and product_key=${product} and scope_type='product'`,
        );
        if (!role) databaseError("22023");
      }
      // Serialize grants/revokes for one target, including targets without a membership row.
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`admin-access:${target}`},0))`,
      );
      const [current] = await tx.execute(
        sql`select updated_at::text as revision, status from iam.product_memberships where product_key=${product} and user_id=${target}::uuid`,
      );
      if (
        "p_expected_updated_at" in args &&
        (current?.revision ?? null) !== args.p_expected_updated_at
      )
        databaseError("40001");
      let existing = false;
      if (operation === "grant") {
        const [user] = await tx.execute(
          sql`select exists(select 1 from iam.admin_targets where id=${target}::uuid) as present`,
        );
        if (!user!.present) databaseError("P0002");
        const [membership] = await tx.execute(
          sql`select exists(select 1 from iam.product_memberships where product_key=${product} and user_id=${target}::uuid and status='active') as active`,
        );
        existing = Boolean(membership!.active);
        await requireCapability(
          tx,
          existing ? "admin.users.update" : "admin.users.create",
        );
        await tx.execute(sql`insert into iam.product_memberships(product_key,user_id,status,valid_from,expires_at,granted_by,granted_at,revoked_by,revoked_at)
        values (${product},${target}::uuid,'active',now(),null,${actor}::uuid,now(),null,null)
        on conflict(product_key,user_id) do update set status='active',updated_at=now(),valid_from=excluded.valid_from,expires_at=null,granted_by=excluded.granted_by,granted_at=excluded.granted_at,revoked_by=null,revoked_at=null`);
        if (product === "admin")
          await tx.execute(sql`insert into iam.product_memberships(product_key,user_id,status,valid_from,expires_at,granted_by,granted_at,revoked_by,revoked_at)
          values ('portfolio',${target}::uuid,'active',now(),null,${actor}::uuid,now(),null,null)
          on conflict(product_key,user_id) do update set status='active',updated_at=now(),valid_from=excluded.valid_from,expires_at=null,granted_by=excluded.granted_by,granted_at=excluded.granted_at,revoked_by=null,revoked_at=null`);
      } else await requireCapability(tx, "admin.users.delete");
      await tx.execute(
        sql`delete from iam.product_role_assignments where product_key=${product} and user_id=${target}::uuid`,
      );
      if (operation === "grant") {
        await tx.execute(
          sql`insert into iam.product_role_assignments(product_key,user_id,role_key,assigned_by,assigned_at) values(${product},${target}::uuid,${args.p_role_key},${actor}::uuid,now())`,
        );
      } else {
        await tx.execute(
          sql`update iam.product_memberships set status='revoked',updated_at=now(),revoked_by=${actor}::uuid,revoked_at=now() where product_key=${product} and user_id=${target}::uuid`,
        );
      }
      await tx.execute(sql`insert into iam.access_audit_events(actor_user_id,target_user_id,product_key,action,subject_type,subject_key,source)
      values(${actor}::uuid,${target}::uuid,${product},${operation === "revoke" ? "access_revoked" : existing ? "access_updated" : "access_created"},${operation === "revoke" ? "product_membership" : "product_role_assignment"},${operation === "revoke" ? product : args.p_role_key},'admin_web')`);
      return null;
    },
    true,
  );
}

/** Retains the existing Admin assignment API for current callers. */
export function changeAdminAccess(
  client: SupabaseClient,
  operation: "grant" | "revoke",
  args: {
    p_actor_user_id: string;
    p_target_user_id: string;
    p_role_key?: string;
  },
) {
  return changeProductAccess(client, "admin", operation, args);
}
