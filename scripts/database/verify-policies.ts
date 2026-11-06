import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sql } from "drizzle-orm";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createDatabase } from "@jayantgoyal/database/node";
import {
  iamPolicyVersions as policies,
  iamPolicyAcceptances as acceptances,
} from "@jayantgoyal/database/schema";
import { withLocalPostgres } from "./local-postgres";
import {
  closeApplicationDatabases,
  withPublicDatabase,
} from "../../packages/web/auth/src/database";
import {
  readPolicyStatus,
  acceptPolicyReleases,
  readPublicPolicy,
} from "../../packages/web/auth/src/policies";
import { policyReleases } from "../../apps/admin/web/src/lib/policy-releases";
const alice = "00000000-0000-4000-8000-000000000001",
  bob = "00000000-0000-4000-8000-000000000002";
const client = (sub: string) =>
  ({
    auth: {
      getSession: async () => ({
        data: { session: { access_token: "local-test" } },
        error: null,
      }),
      getUser: async () => ({ data: { user: { id: sub } }, error: null }),
      getClaims: async () => ({
        data: {
          claims: {
            sub,
            role: "authenticated",
            exp: Date.now() / 1000 + 600,
            aal: "aal2",
          },
        },
        error: null,
      }),
    },
  }) as unknown as SupabaseClient;
const loginUrl = (url: string, name: string) => {
  const u = new URL(url);
  u.username = `jg_${name}`;
  return u.toString();
};
async function main() {
  await withLocalPostgres(async (url, execute) => {
    execute(
      readFileSync("supabase/tests/studio-workspaces/fixture.sql", "utf8"),
    );
    execute(`insert into iam.products(key,name) values ('auth','Auth'),('admin','Admin');
  insert into iam.roles(key,name,scope_type,product_key) values ('admin.full_access','Full access','product','admin');
  insert into iam.product_memberships(product_key,user_id) values ('admin','${alice}');
  insert into iam.product_role_assignments(product_key,user_id,role_key) values ('admin','${alice}','admin.full_access');
  insert into iam.policy_versions(product_key,policy_key,version,effective_at) values ('studio','terms','2026-01-26','2026-01-26T00:00:00Z');
  insert into iam.policy_acceptances(user_id,policy_version_id) select '${alice}',id from iam.policy_versions where product_key='studio';`);
    const migration = readFileSync(
      "drizzle/0008_versioned_policy_content.sql",
      "utf8",
    );
    execute(migration.slice(migration.indexOf("INSERT INTO iam.capabilities")));
    execute(`INSERT INTO iam.policy_versions(product_key,policy_key,version,title,summary,content,effective_at,published_at,is_required)
      SELECT product_key,policy_key,'2026-11-06.1',title,replace(summary,'Jayant’s','Jayant Goyal’s'),replace(content,'Jayant’s','Jayant Goyal’s'),now(),now(),is_required FROM iam.policy_versions WHERE product_key='auth';`);
    const reset = readFileSync(
      "drizzle/0012_reset_policy_baseline.sql",
      "utf8",
    );
    execute(reset.slice(reset.indexOf("-- Reset policy records")));
    process.env.APP_DATABASE_URL = loginUrl(url, "portfolio");
    const owner = createDatabase({ connectionString: url });
    try {
      assert.equal(
        (await owner.db.select().from(policies)).length,
        3,
        "Only the current baseline remains",
      );
      assert.equal(
        (await owner.db.select().from(acceptances)).length,
        0,
        "Earlier approvals removed",
      );
      const publicTerms = await withPublicDatabase((tx) =>
        readPublicPolicy(tx, "terms"),
      );
      assert.ok(publicTerms.release);
      process.env.APP_DATABASE_URL = loginUrl(url, "admin");
      const status = await readPolicyStatus(client(alice), "studio");
      assert.equal(status.error, null);
      assert.equal(
        status.data!.pending.length,
        1,
        "The current baseline requires approval",
      );
      const required = status.data!.pending[0]!;
      assert.deepEqual(
        (
          await acceptPolicyReleases(client(alice), "studio", [
            "00000000-0000-4000-8000-000000000099",
          ])
        ).data,
        { conflict: true },
        "Unreviewed release cannot be accepted by stale ID",
      );
      assert.deepEqual(
        (await acceptPolicyReleases(client(alice), "studio", [required.id]))
          .data,
        { conflict: false },
      );
      assert.equal(
        (await readPolicyStatus(client(alice), "studio")).data!.pending.length,
        0,
      );
      const values = {
        product_key: "auth",
        policy_key: "terms",
        version: "test-v2",
        title: "Updated terms",
        summary: "Test release",
        content: "## New requirements\n\nReview these terms.",
        effective_at: new Date().toISOString(),
        is_required: true,
      };
      assert.ok(
        (await policyReleases(client(bob), { action: "create", values })).error,
        "Non-admin cannot create drafts",
      );
      const create = await policyReleases(client(alice), {
        action: "create",
        values,
      });
      assert.equal(create.error, null);
      const draftId = (create.data as { row: { id: string } }).row.id;
      assert.equal(
        (await withPublicDatabase((tx) => readPublicPolicy(tx, "terms")))
          .release!.version,
        "2026-11-06.1",
        "Draft stays private",
      );
      const rows = (await policyReleases(client(alice))).data as {
        rows: { id: string; fingerprint: string }[];
      };
      const fingerprint = rows.rows.find(
        (row) => row.id === draftId,
      )!.fingerprint;
      assert.ok(
        (
          await policyReleases(client(alice), {
            action: "save",
            id: draftId,
            fingerprint: "stale",
            values,
          })
        ).data &&
          "conflict" in
            (
              await policyReleases(client(alice), {
                action: "save",
                id: draftId,
                fingerprint: "stale",
                values,
              })
            ).data!,
        "Stale editor cannot overwrite draft",
      );
      const publish = await policyReleases(client(alice), {
        action: "publish",
        id: draftId,
        fingerprint,
        values,
      });
      assert.equal(publish.error, null);
      const updated = await withPublicDatabase((tx) =>
        readPublicPolicy(tx, "terms"),
      );
      assert.equal(updated.release!.version, "test-v2");
      const immutable = await policyReleases(client(alice), {
        action: "save",
        id: draftId,
        fingerprint,
        values: { ...values, content: "Tampered" },
      });
      assert.ok(immutable.data && "conflict" in immutable.data);
      assert.deepEqual(
        (await acceptPolicyReleases(client(alice), "studio", [required.id]))
          .data,
        { conflict: true },
        "Publication invalidates stale acceptance attempt",
      );
      assert.equal(
        (await readPolicyStatus(client(alice), "studio")).data!.pending[0]!.id,
        draftId,
      );
      assert.equal(
        (await owner.db.select().from(acceptances)).length,
        1,
        "Current approval remains unchanged",
      );
      // Prove a non-required notice does not erase the latest required acceptance obligation.
      await owner.db.insert(policies).values({
        ...values,
        version: "test-v3",
        is_required: false,
        effective_at: new Date(Date.now() + 1000).toISOString(),
        published_at: new Date().toISOString(),
      });
      await owner.db.execute(
        sql`update iam.policy_versions set effective_at=now() where version='test-v3'`,
      );
      assert.ok(
        (await readPolicyStatus(client(alice), "studio")).data!.pending.some(
          (row) => row.id === draftId,
        ),
      );
      console.log(
        "Policy workflows passed: clean baseline, approval reset, public/draft RLS, capability denial, immutable publication, stale draft/acceptance conflicts and required-version renewal.",
      );
    } finally {
      await closeApplicationDatabases();
      await owner.close();
    }
  });
}
void main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
