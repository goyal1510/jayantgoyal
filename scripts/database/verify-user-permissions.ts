import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sql } from "drizzle-orm";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createDatabase, createRlsDatabase } from "@jayantgoyal/database/node";
import { changeProductAccess } from "../../packages/web/auth/src/access-data";
import { closeApplicationDatabases } from "../../packages/web/auth/src/database";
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

import { changeAccessControl } from "../../apps/admin/web/src/lib/access-control.server";
import {
  readUserPermissions,
  saveUserPermissions,
} from "../../apps/admin/web/src/lib/user-permissions.server";

/** Real DB tests for role defaults, per-user exceptions, and non-bypassable product/attribute gates. */
async function main() {
  await withLocalPostgres(async (url, execute) => {
    execute(
      readFileSync("supabase/tests/studio-workspaces/fixture.sql", "utf8"),
    );
    execute(`insert into iam.products(key,name) values('auth','Auth'),('admin','Admin'),('portfolio','Portfolio');
   insert into iam.roles(key,name,scope_type,product_key) values('admin.full_access','Full access','product','admin'),('admin.viewer','Viewer','product','admin');
   insert into iam.capabilities(key,product_key,resource,action) select 'admin.users.'||action,'admin','users',action from unnest(array['read','create','update','delete']) action;
   insert into iam.product_memberships(product_key,user_id) values('admin','${actor}'),('admin','${target}');
   insert into iam.product_role_assignments(product_key,user_id,role_key) values('admin','${actor}','admin.full_access'),('admin','${target}','admin.viewer');`);
    const migration = readFileSync(
      "drizzle/0014_admin_access_control.sql",
      "utf8",
    );
    execute(migration.slice(migration.indexOf("-- Seed control-plane")));
    execute(
      "insert into iam.role_capabilities(role_key,capability_key) select 'admin.full_access',key from iam.capabilities where product_key='admin' on conflict do nothing",
    );
    const owner = createDatabase({ connectionString: url });
    const address = new URL(url);
    address.username = "jg_admin";
    process.env.APP_DATABASE_URL = address.href;
    const studioAddress = new URL(url);
    studioAddress.username = "jg_studio";
    const studio = createRlsDatabase({
      connectionString: studioAddress.href,
      product: "studio",
    });
    const admin = client(actor);
    const read = async () => {
      const r = await readUserPermissions(admin, target);
      assert.equal(r.error, null, JSON.stringify(r.error));
      return r.data!;
    };
    const save = async (
      changes: { key: string; effect: "allow" | "deny" | "inherit" }[],
    ) => {
      const s = await read();
      const r = await saveUserPermissions(admin, {
        user_id: target,
        revision: s.revision,
        changes,
      });
      assert.equal(r.error, null, JSON.stringify(r.error));
      return r.data!;
    };
    const allowed = async (key: string, sub = target, aal = "aal2") => {
      const [r] = await studio.run({ sub, role: "authenticated", aal }, (tx) =>
        tx.execute(
          sql`select exists(select 1 from iam.current_capabilities where capability_key=${key}) as allowed`,
        ),
      );
      return r!.allowed;
    };
    try {
      assert.equal(
        (
          await changeAccessControl(admin, {
            kind: "role",
            action: "save",
            key: "studio.reader",
            name: "Reader",
            description: "Read only",
            product: "studio",
            capabilities: ["studio.scratchpad.read"],
            revision: null,
          })
        ).error,
        null,
      );
      assert.equal(
        (
          await changeProductAccess(admin, "studio", "grant", {
            p_actor_user_id: actor,
            p_target_user_id: target,
            p_role_key: "studio.reader",
          })
        ).error,
        null,
      );
      await owner.db.execute(
        sql`delete from iam.product_role_assignments where user_id=${actor}::uuid and product_key='studio'`,
      );
      await owner.db.execute(
        sql`insert into iam.product_role_assignments(product_key,user_id,role_key) values('studio',${actor}::uuid,'studio.reader')`,
      );
      const initial = await read();
      assert.deepEqual(
        initial.rows.find((r) => r.key === "studio.scratchpad.read")
          ?.role_sources,
        ["studio.reader"],
      );
      assert.equal(await allowed("studio.scratchpad.read"), true);
      assert.equal(await allowed("studio.scratchpad.create"), false);
      await save([
        { key: "studio.scratchpad.read", effect: "deny" },
        { key: "studio.scratchpad.create", effect: "allow" },
      ]);
      assert.equal(
        await allowed("studio.scratchpad.read"),
        false,
        "deny removes inherited grant",
      );
      assert.equal(
        await allowed("studio.scratchpad.create"),
        true,
        "allow adds beyond the role",
      );
      assert.equal(
        await allowed("studio.scratchpad.create", actor),
        false,
        "exceptions never cross users",
      );
      await assert.rejects(
        studio.run({ sub: target, role: "authenticated", aal: "aal2" }, (tx) =>
          tx.execute(
            sql`insert into studio.scratchpad_boards(user_id,name) values(${actor}::uuid,'Wrong owner')`,
          ),
        ),
      );
      assert.equal(
        (
          await saveUserPermissions(admin, {
            user_id: target,
            revision: initial.revision,
            changes: [{ key: "studio.scratchpad.read", effect: "allow" }],
          })
        ).error?.code,
        "40001",
      );
      assert.equal(
        (
          await saveUserPermissions(client(target), {
            user_id: actor,
            revision: initial.revision,
            changes: [{ key: "studio.scratchpad.read", effect: "deny" }],
          })
        ).error?.code,
        "42501",
      );
      const own = await readUserPermissions(admin, actor);
      assert.equal(own.error, null);
      assert.equal(
        (
          await saveUserPermissions(admin, {
            user_id: actor,
            revision: own.data!.revision,
            changes: [{ key: "studio.scratchpad.read", effect: "allow" }],
          })
        ).error?.code,
        "42501",
      );
      await save([
        { key: "studio.scratchpad.read", effect: "inherit" },
        { key: "studio.scratchpad.create", effect: "inherit" },
      ]);
      assert.equal(await allowed("studio.scratchpad.read"), true);
      assert.equal(
        await allowed("studio.scratchpad.create"),
        false,
        "reset restores role defaults",
      );
      await save([{ key: "studio.scratchpad.create", effect: "allow" }]);
      assert.equal(
        (
          await changeAccessControl(admin, {
            kind: "rule",
            action: "save",
            id: null,
            name: "MFA",
            capability: "studio.scratchpad.create",
            condition: "require_mfa",
            start: null,
            end: null,
            enabled: true,
            revision: null,
          })
        ).error,
        null,
      );
      assert.equal(
        await allowed("studio.scratchpad.create", target, "aal1"),
        false,
        "allow does not bypass ABAC",
      );
      assert.equal(await allowed("studio.scratchpad.create"), true);
      await owner.db.execute(
        sql`update iam.product_memberships set status='revoked',revoked_by='00000000-0000-4000-8000-000000000001',revoked_at=now() where user_id=${target}::uuid and product_key='studio'`,
      );
      assert.equal(
        await allowed("studio.scratchpad.create"),
        false,
        "allow does not bypass product admission",
      );
      await owner.db.execute(
        sql`update iam.product_memberships set status='active',revoked_by=null,revoked_at=null where user_id=${target}::uuid and product_key='studio'`,
      );
      const current = await read();
      assert.equal(
        (
          await saveUserPermissions(admin, {
            user_id: target,
            revision: current.revision,
            changes: [
              { key: "studio.scratchpad.read", effect: "deny" },
              { key: "admin.access.manage", effect: "allow" },
            ],
          })
        ).error?.code,
        "22023",
      );
      assert.equal(
        await allowed("studio.scratchpad.read"),
        true,
        "late validation failure rolls back earlier cells",
      );
      await owner.db.execute(
        sql`alter table iam.access_audit_events add constraint test_override_audit check(subject_type<>'permission_override') not valid`,
      );
      const failed = await saveUserPermissions(admin, {
        user_id: target,
        revision: (await read()).revision,
        changes: [{ key: "studio.scratchpad.read", effect: "deny" }],
      });
      assert.equal(failed.error?.code, "23514");
      assert.equal(
        await allowed("studio.scratchpad.read"),
        true,
        "audit failure rolls back the batch",
      );
      await owner.db.execute(
        sql`alter table iam.access_audit_events drop constraint test_override_audit`,
      );
      await assert.rejects(
        studio.run({ sub: target, role: "authenticated", aal: "aal2" }, (tx) =>
          tx.execute(
            sql`insert into iam.user_permission_overrides(user_id,capability_key,effect) values(${target}::uuid,'studio.scratchpad.read','allow')`,
          ),
        ),
      );
      console.log(
        "User permission matrix passed: inheritance, allow/deny/reset, user isolation, ownership/product/MFA gates, self/viewer denial, stale edits, atomic validation and audit rollback.",
      );
    } finally {
      await studio.close();
      await closeApplicationDatabases();
      await owner.close();
    }
  });
}
void main().catch((error) => {
  console.error(
    error instanceof Error ? error.message : "Local validation failed.",
  );
  process.exitCode = 1;
});
