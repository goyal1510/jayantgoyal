import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sql } from "drizzle-orm";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createDatabase, createRlsDatabase } from "@jayantgoyal/database/node";
import { changeProductAccess } from "../../packages/web/auth/src/access-data";
import {
  closeApplicationDatabases,
  withUserDatabase,
} from "../../packages/web/auth/src/database";
import { withLocalPostgres } from "./local-postgres";

const actor = "00000000-0000-4000-8000-000000000001";
const target = "00000000-0000-4000-8000-000000000002";

function client(sub: string) {
  return {
    auth: {
      getSession: async () => ({
        data: { session: { access_token: "local-access-fixture" } },
        error: null,
      }),
      getUser: async () => ({ data: { user: { id: sub } }, error: null }),
      getClaims: async () => ({
        data: {
          claims: {
            sub,
            role: "authenticated",
            aal: "aal2",
            exp: Date.now() / 1000 + 600,
          },
        },
        error: null,
      }),
    },
  } as unknown as SupabaseClient;
}

/** Runs the real authorization, mutation and RLS paths in a disposable local database. */
async function main() {
  await withLocalPostgres(async (url, execute) => {
    execute(
      readFileSync("supabase/tests/studio-workspaces/fixture.sql", "utf8"),
    );
    execute(`
      insert into iam.products(key,name) values ('auth','Auth'),('admin','Admin'),('portfolio','Portfolio');
      insert into iam.roles(key,name,scope_type,product_key) values ('admin.full_access','Full access','product','admin'),('admin.viewer','Viewer','product','admin');
      insert into iam.capabilities(key,product_key,resource,action) select 'admin.users.'||action,'admin','users',action from unnest(array['read','create','update','delete']) action;
      insert into iam.role_capabilities(role_key,capability_key) select 'admin.full_access',key from iam.capabilities where product_key='admin';
      insert into iam.role_capabilities(role_key,capability_key) values ('admin.viewer','admin.users.read');
      insert into iam.product_memberships(product_key,user_id) values ('admin','${actor}'),('admin','${target}');
      insert into iam.product_role_assignments(product_key,user_id,role_key) values ('admin','${actor}','admin.full_access'),('admin','${target}','admin.viewer');
    `);
    const owner = createDatabase({ connectionString: url });
    const address = new URL(url);
    address.username = "jg_admin";
    process.env.APP_DATABASE_URL = address.href;
    const admin = client(actor);
    const viewer = client(target);
    const args = {
      p_actor_user_id: actor,
      p_target_user_id: target,
      p_role_key: "studio.member",
    };
    const revision = async () =>
      (
        await owner.db.execute(
          sql`select updated_at::text as revision from iam.product_memberships where product_key='studio' and user_id=${target}::uuid`,
        )
      )[0]?.revision as string;
    try {
      assert.equal(
        (
          await changeProductAccess(viewer, "studio", "grant", {
            ...args,
            p_actor_user_id: target,
            p_target_user_id: actor,
          })
        ).error?.code,
        "42501",
      );
      assert.equal(
        (
          await changeProductAccess(admin, "studio", "grant", {
            ...args,
            p_actor_user_id: target,
          })
        ).error?.code,
        "42501",
      );
      assert.equal(
        (
          await changeProductAccess(admin, "studio", "grant", {
            ...args,
            p_target_user_id: actor,
          })
        ).error?.code,
        "22023",
      );
      assert.equal(
        (
          await changeProductAccess(admin, "studio", "grant", {
            ...args,
            p_role_key: "admin.full_access",
          })
        ).error?.code,
        "22023",
      );
      assert.equal(
        (await changeProductAccess(admin, "auth" as "studio", "revoke", args))
          .error?.code,
        "22023",
      );

      assert.equal(
        (
          await changeProductAccess(admin, "studio", "revoke", {
            ...args,
            p_expected_updated_at: await revision(),
          })
        ).error,
        null,
      );
      let [row] = await owner.db.execute(
        sql`select status from iam.product_memberships where product_key='studio' and user_id=${target}::uuid`,
      );
      assert.equal(row!.status, "revoked");
      assert.equal(
        (
          await owner.db.execute(
            sql`select role_key from iam.product_role_assignments where user_id=${target}::uuid and product_key='admin'`,
          )
        )[0]?.role_key,
        "admin.viewer",
      );

      const stale = await revision();
      assert.equal(
        (
          await changeProductAccess(admin, "studio", "grant", {
            ...args,
            p_expected_updated_at: stale,
          })
        ).error,
        null,
      );
      assert.equal(
        (
          await changeProductAccess(admin, "studio", "revoke", {
            ...args,
            p_expected_updated_at: stale,
          })
        ).error?.code,
        "40001",
      );
      assert.equal(
        (await changeProductAccess(admin, "admin", "revoke", args)).error,
        null,
      );
      [row] = await owner.db.execute(
        sql`select status from iam.product_memberships where product_key='studio' and user_id=${target}::uuid`,
      );
      assert.equal(row!.status, "active");

      assert.equal(
        (await changeProductAccess(admin, "studio", "revoke", args)).error,
        null,
      );
      const [count] = await owner.db.execute(
        sql`select count(*)::int as count from iam.access_audit_events`,
      );
      await owner.db.execute(
        sql`alter table iam.access_audit_events add constraint test_studio_audit_failure check(product_key <> 'studio') not valid`,
      );
      try {
        assert.equal(
          (await changeProductAccess(admin, "studio", "grant", args)).error
            ?.code,
          "23514",
        );
        assert.equal(
          (
            await owner.db.execute(
              sql`select status from iam.product_memberships where product_key='studio' and user_id=${target}::uuid`,
            )
          )[0]?.status,
          "revoked",
        );
        assert.equal(
          (
            await owner.db.execute(
              sql`select count(*)::int as count from iam.access_audit_events`,
            )
          )[0]?.count,
          count!.count,
        );
      } finally {
        await owner.db.execute(
          sql`alter table iam.access_audit_events drop constraint test_studio_audit_failure`,
        );
      }

      await assert.rejects(
        withUserDatabase("admin", admin, (tx) =>
          tx.execute(
            sql`update iam.product_memberships set status='active' where product_key='studio' and user_id=${target}::uuid`,
          ),
        ),
      );
      const studioAddress = new URL(url);
      studioAddress.username = "jg_studio";
      const studio = createRlsDatabase({
        product: "studio",
        connectionString: studioAddress.href,
      });
      try {
        const [denied] = await studio.run(
          { sub: target, role: "authenticated" },
          (tx) =>
            tx.execute(
              sql`select exists(select 1 from iam.current_products where product_key='studio') as active`,
            ),
        );
        assert.equal(denied!.active, false);
        assert.equal(
          (await changeProductAccess(admin, "studio", "grant", args)).error,
          null,
        );
        const [allowed] = await studio.run(
          { sub: target, role: "authenticated" },
          (tx) =>
            tx.execute(
              sql`select exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.create') as allowed`,
            ),
        );
        assert.equal(allowed!.allowed, true);
      } finally {
        await studio.close();
      }
      console.log(
        "Product access passed: independent Admin/Studio grants and revocation, caller binding, viewer denial, self/role allowlists, stale-edit conflicts, RLS, live capability changes, and audit rollback.",
      );
    } finally {
      await closeApplicationDatabases();
      await owner.close();
    }
  });
}
void main().catch(() => {
  console.error(
    "Local product access validation failed. No remote database was used.",
  );
  process.exitCode = 1;
});
