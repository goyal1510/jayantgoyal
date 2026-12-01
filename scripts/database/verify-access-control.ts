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

import {
  changeAccessControl,
  readAccessCatalog,
} from "../../apps/admin/web/src/lib/access-control.server";
import type { AccessChange } from "../../apps/admin/web/src/lib/access-control";

/** Exercise real restricted SQL roles and RBAC/ABAC decisions in a disposable cluster. */
async function main() {
  await withLocalPostgres(async (url, execute) => {
    execute(
      readFileSync("supabase/tests/studio-workspaces/fixture.sql", "utf8"),
    );
    execute(`
      insert into iam.products(key,name) values ('auth','Auth'),('admin','Admin'),('portfolio','Portfolio');
      insert into iam.roles(key,name,scope_type,product_key) values ('admin.full_access','Full access','product','admin'),('admin.viewer','Viewer','product','admin');
      insert into iam.capabilities(key,product_key,resource,action) select 'admin.users.'||action,'admin','users',action from unnest(array['read','create','update','delete']) action;
      insert into iam.product_memberships(product_key,user_id) values ('admin','${actor}'),('admin','${target}');
      insert into iam.product_role_assignments(product_key,user_id,role_key) values ('admin','${actor}','admin.full_access'),('admin','${target}','admin.viewer');
    `);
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
    const admin = client(actor),
      viewer = client(target);
    const role: AccessChange = {
      kind: "role",
      action: "save",
      key: "studio.notes_reader",
      name: "Notes reader",
      description: "Read personal boards",
      product: "studio",
      capabilities: ["studio.scratchpad.read"],
      revision: null,
    };
    const catalog = async () => {
      const result = await readAccessCatalog(admin);
      assert.equal(result.error, null, "catalog read");
      return result.data!;
    };
    const save = async (input: AccessChange) => {
      const result = await changeAccessControl(admin, input);
      assert.equal(result.error, null, JSON.stringify(result.error));
      return result.data!;
    };
    const studioAddress = new URL(url);
    studioAddress.username = "jg_studio";
    const studio = createRlsDatabase({
      connectionString: studioAddress.href,
      product: "studio",
    });
    const allows = async (
      aal: string,
      capability = "studio.scratchpad.read",
    ) => {
      const [row] = await studio.run(
        { sub: target, role: "authenticated", aal },
        (tx) =>
          tx.execute(
            sql`select exists(select 1 from iam.current_capabilities where capability_key=${capability}) as allowed`,
          ),
      );
      return row!.allowed;
    };
    try {
      assert.equal(
        (await readAccessCatalog(viewer)).error,
        null,
        "viewer can inspect the catalog",
      );
      await assert.rejects(
        studio.run({ sub: target, role: "authenticated", aal: "aal2" }, (tx) =>
          tx.execute(
            sql`insert into iam.access_rules(name,capability_key,condition) values('Forbidden','studio.scratchpad.read','require_mfa')`,
          ),
        ),
      );
      assert.equal(
        (await changeAccessControl(viewer, role)).error?.code,
        "42501",
      );
      await save(role);
      const loaded = (await catalog()).roles.find((r) => r.key === role.key)!;
      assert.equal(loaded.is_system, false);
      assert.deepEqual(loaded.capabilities, ["studio.scratchpad.read"]);
      assert.equal(
        (
          await changeAccessControl(admin, {
            ...role,
            key: "admin.full_access",
            product: "admin",
            revision: (await catalog()).roles.find(
              (r) => r.key === "admin.full_access",
            )!.revision,
          })
        ).error?.code,
        "42501",
      );
      assert.equal(
        (
          await changeAccessControl(admin, {
            ...role,
            key: "studio.invalid",
            capabilities: ["admin.users.delete"],
          })
        ).error?.code,
        "22023",
      );
      assert.equal(
        (
          await changeProductAccess(admin, "studio", "grant", {
            p_actor_user_id: actor,
            p_target_user_id: target,
            p_role_key: role.key,
          })
        ).error,
        null,
      );
      assert.equal(await allows("aal1"), true);
      assert.equal(await allows("aal2", "studio.scratchpad.create"), false);
      assert.equal(
        (
          await changeAccessControl(admin, {
            kind: "role",
            action: "delete",
            key: role.key,
            revision: loaded.revision,
          })
        ).error?.code,
        "23503",
      );
      await owner.db.execute(
        sql`insert into studio.scratchpad_boards(user_id,name) values(${target}::uuid,'Own'),(${actor}::uuid,'Other owner')`,
      );
      const visible = await studio.run(
        { sub: target, role: "authenticated", aal: "aal2" },
        (tx) => tx.execute(sql`select name from studio.scratchpad_boards`),
      );
      assert.deepEqual(
        visible.map((r) => r.name),
        ["Own"],
        "ownership survives custom role",
      );
      const rule: AccessChange = {
        kind: "rule",
        action: "save",
        id: null,
        name: "MFA for notes",
        capability: "studio.scratchpad.read",
        condition: "require_mfa",
        start: null,
        end: null,
        enabled: true,
        revision: null,
      };
      const added = await save(rule);
      assert.equal(await allows("aal1"), false);
      assert.equal(await allows("aal2"), true);
      const denied = await studio.run(
        { sub: target, role: "authenticated", aal: "aal1" },
        (tx) => tx.execute(sql`select name from studio.scratchpad_boards`),
      );
      assert.equal(denied.length, 0, "RLS enforces attribute rules");
      const current = (await catalog()).rules.find((r) => r.id === added.key)!;
      await save({
        ...rule,
        id: current.id,
        enabled: false,
        revision: current.revision,
      });
      assert.equal(await allows("aal1"), true, "disabled rules are ignored");
      assert.equal(
        (
          await changeAccessControl(admin, {
            kind: "rule",
            action: "delete",
            key: current.id,
            revision: current.revision,
          })
        ).error?.code,
        "40001",
      );
      const hour = Number(
        (
          await owner.db.execute(
            sql`select extract(hour from (statement_timestamp() at time zone 'UTC'))::int as hour`,
          )
        )[0]!.hour,
      );
      const outside = hour === 0 ? 1 : 0;
      const hours = await save({
        ...rule,
        name: "Hours",
        condition: "utc_hours",
        start: outside,
        end: outside + 1,
      });
      assert.equal(
        await allows("aal2"),
        false,
        "outside time window denies even MFA",
      );
      const hourRule = (await catalog()).rules.find((r) => r.id === hours.key)!;
      await save({
        ...rule,
        id: hourRule.id,
        name: "Hours",
        condition: "utc_hours",
        start: 0,
        end: 24,
        revision: hourRule.revision,
      });
      assert.equal(
        await allows("aal2"),
        true,
        "inside time window allows existing RBAC",
      );
      const mfa = (await catalog()).rules.find((r) => r.id === current.id)!;
      await save({ ...rule, id: mfa.id, revision: mfa.revision });
      assert.equal(await allows("aal1"), false, "all enabled rules must pass");
      assert.equal(await allows("aal2"), true);
      assert.equal(
        (
          await changeAccessControl(admin, {
            ...rule,
            capability: "admin.access.manage",
          })
        ).error?.code,
        "23514",
        "control-plane rules blocked in DB",
      );
      // Assigned roles cannot be edited by their own holders.
      await owner.db.execute(
        sql`insert into iam.product_role_assignments(product_key,user_id,role_key) values('studio',${actor}::uuid,${role.key})`,
      );
      assert.equal(
        (
          await changeAccessControl(admin, {
            ...role,
            revision: loaded.revision,
          })
        ).error?.code,
        "42501",
      );
      await owner.db.execute(
        sql`delete from iam.product_role_assignments where role_key=${role.key} and user_id=${actor}::uuid`,
      );
      const auditCount = Number(
        (
          await owner.db.execute(
            sql`select count(*) as count from iam.access_audit_events`,
          )
        )[0]!.count,
      );
      await owner.db.execute(
        sql`alter table iam.access_audit_events add constraint test_control_audit check(subject_key<>'studio.rollback') not valid`,
      );
      assert.equal(
        (await changeAccessControl(admin, { ...role, key: "studio.rollback" }))
          .error?.code,
        "23514",
      );
      assert.equal(
        (
          await owner.db.execute(
            sql`select key from iam.roles where key='studio.rollback'`,
          )
        ).length,
        0,
      );
      assert.equal(
        Number(
          (
            await owner.db.execute(
              sql`select count(*) as count from iam.access_audit_events`,
            )
          )[0]!.count,
        ),
        auditCount,
      );
      await save({
        ...role,
        name: "Updated reader",
        revision: loaded.revision,
      });
      assert.equal(
        (
          await changeAccessControl(admin, {
            ...role,
            revision: loaded.revision,
          })
        ).error?.code,
        "40001",
      );
      assert.equal(
        (
          await changeProductAccess(admin, "studio", "revoke", {
            p_actor_user_id: actor,
            p_target_user_id: target,
          })
        ).error,
        null,
      );
      const fresh = (await catalog()).roles.find((r) => r.key === role.key)!;
      await save({
        kind: "role",
        action: "delete",
        key: role.key,
        revision: fresh.revision,
      });
      assert.equal(
        (await catalog()).roles.some((r) => r.key === role.key),
        false,
      );
      console.log(
        "Access control passed: RBAC CRUD and assignment, permission isolation, system/self protection, ABAC MFA/hours and RLS, stale revisions, audit rollback, and deletion.",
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
    error instanceof Error
      ? error.message
      : "Local access-control validation failed.",
  );
  process.exitCode = 1;
});
