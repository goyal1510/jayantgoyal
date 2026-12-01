import "server-only";
import { sql } from "drizzle-orm";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireCapability } from "@jayantgoyal/database";
import { runData } from "@jayantgoyal/web-auth/data";
import type { ProductAccess } from "./user-access";

/** Return product-owned role choices; grant commands revalidate this catalog under lock. */
export function readAssignableRoles(client: SupabaseClient) {
  return runData(
    client,
    async (tx) => {
      await requireCapability(tx, "admin.users.read");
      return [
        ...(await tx.execute<
          {
            key: string;
            name: string;
            product_key: "admin" | "studio";
          } & Record<string, unknown>
        >(
          sql`select key,name,product_key from iam.roles where scope_type='product' and product_key in ('admin','studio') order by is_system desc,name`,
        )),
      ];
    },
    true,
  );
}

/** Read bounded IAM access state; revisions preserve PostgreSQL timestamp precision. */
export function readUserAccess(client: SupabaseClient) {
  return runData(
    client,
    async (tx) => {
      await requireCapability(tx, "admin.users.read");
      return [
        ...(await tx.execute<
          ProductAccess & { user_id: string; product_key: string } & Record<
              string,
              unknown
            >
        >(sql`
      select m.user_id,m.product_key,m.status,m.updated_at::text as revision,
        m.status='active' and m.valid_from<=now() and (m.expires_at is null or m.expires_at>now()) as active,
        coalesce(array_agg(r.role_key order by r.role_key) filter(where r.role_key is not null and (r.expires_at is null or r.expires_at>now())),array[]::text[]) as roles
      from iam.product_memberships m left join iam.product_role_assignments r on r.product_key=m.product_key and r.user_id=m.user_id
      group by m.product_key,m.user_id order by m.user_id,m.product_key limit 10001
    `)),
      ];
    },
    true,
  );
}
