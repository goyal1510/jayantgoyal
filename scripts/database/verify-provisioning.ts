import assert from "node:assert/strict";
import { sql } from "drizzle-orm";
import { createDatabase, createRlsDatabase } from "@jayantgoyal/database/node";
import { withLocalPostgres } from "./local-postgres";

/** First-request provisioning must be race-safe and must never undo revocation. */
async function main() {
  await withLocalPostgres(async (url, execute) => {
    const id = "00000000-0000-4000-8000-000000000001";
    execute(
      `insert into iam.products(key,name) values ('auth','Auth'); insert into auth.users(id) values ('${id}');`,
    );
    const owner = createDatabase({ connectionString: url });
    const pools = (["auth", "studio", "admin"] as const).map((product) => {
      const address = new URL(url);
      address.username = `jg_${product}`;
      return createRlsDatabase({ product, connectionString: address.href });
    });
    try {
      const identity = { sub: id, role: "authenticated" as const };
      await Promise.all(
        pools.map((pool) => pool.run(identity, async () => {})),
      );
      const [counts] = await owner.db.execute(
        sql`select (select count(*)::int from iam.profiles) as profiles,(select count(*)::int from iam.product_memberships) as memberships`,
      );
      assert.deepEqual({ ...counts }, { profiles: 1, memberships: 1 });
      // Missing halves are repaired, but a failed first request leaves neither row.
      await owner.db.execute(
        sql`delete from iam.product_memberships where user_id=${id}`,
      );
      await pools[0]!.run(identity, async () => {});
      await owner.db.execute(sql`delete from iam.profiles where user_id=${id}`);
      await pools[0]!.run(identity, async () => {});
      const [repaired] = await owner.db.execute(sql`
        select (select count(*)::int from iam.profiles where user_id=${id}) as profiles,
        (select count(*)::int from iam.product_memberships where user_id=${id}) as memberships`);
      assert.deepEqual({ ...repaired }, { profiles: 1, memberships: 1 });
      const secondId = "00000000-0000-4000-8000-000000000002";
      await owner.db.execute(
        sql`insert into auth.users(id) values (${secondId})`,
      );
      await assert.rejects(
        pools[0]!.run({ sub: secondId, role: "authenticated" }, async () => {
          throw new Error("rollback provisioning");
        }),
        /rollback provisioning/,
      );
      const [rolledBack] = await owner.db.execute(sql`
        select (select count(*)::int from iam.profiles where user_id=${secondId}) as profiles,
        (select count(*)::int from iam.product_memberships where user_id=${secondId}) as memberships`);
      assert.deepEqual({ ...rolledBack }, { profiles: 0, memberships: 0 });
      await pools[0]!.run(identity, async (tx) => {
        const [claims] = await tx.execute(
          sql`select auth.uid() as id,current_user as role`,
        );
        assert.deepEqual({ ...claims }, { id, role: "authenticated" });
      });

      // Reusing a warm pool must still detect newly elevated login privileges.
      let reached = false;
      const wrongAddress = new URL(url);
      wrongAddress.username = "jg_studio";
      for (const connectionString of [url, wrongAddress.href]) {
        const wrongPool = createRlsDatabase({
          product: "auth",
          connectionString,
        });
        try {
          await assert.rejects(
            wrongPool.run(identity, async () => {
              reached = true;
            }),
          );
          assert.equal(reached, false);
        } finally {
          await wrongPool.close();
        }
      }
      for (const change of [
        ["alter role jg_auth bypassrls", "alter role jg_auth nobypassrls"],
        ["grant service_role to jg_auth", "revoke service_role from jg_auth"],
        [
          "create table iam.wrapper_owner_probe(id int); alter table iam.wrapper_owner_probe owner to jg_auth",
          "drop table iam.wrapper_owner_probe",
        ],
        ["alter role jg_auth superuser", "alter role jg_auth nosuperuser"],
      ]) {
        execute(change[0]!);
        try {
          await assert.rejects(
            pools[0]!.run(identity, async () => {
              reached = true;
            }),
          );
          assert.equal(reached, false);
        } finally {
          execute(change[1]!);
        }
        await pools[0]!.run(identity, async () => {});
      }
      await owner.db.execute(
        sql`update iam.profiles set status='suspended',first_name='Keep' where user_id=${id}`,
      );
      await owner.db.execute(
        sql`update iam.product_memberships set status='revoked',revoked_at=now() where user_id=${id}`,
      );
      for (const pool of pools)
        await pool.run(identity, async (tx) => {
          const [access] = await tx.execute(
            sql`select exists(select 1 from iam.current_products) as granted`,
          );
          assert.equal(access?.granted, false);
        });
      const [profile] = await owner.db.execute(
        sql`select status,first_name from iam.profiles where user_id=${id}`,
      );
      assert.deepEqual(
        { ...profile },
        { status: "suspended", first_name: "Keep" },
      );
      const [membership] = await owner.db.execute(
        sql`select status from iam.product_memberships where user_id=${id}`,
      );
      assert.equal(membership?.status, "revoked");
      await assert.rejects(
        owner.db.transaction(async (tx) => {
          await tx.execute(sql`set local role authenticated`);
          await tx.execute(
            sql`insert into iam.profiles(user_id) values ('00000000-0000-4000-8000-000000000002')`,
          );
        }),
      );
      console.log(
        "Provisioning passed: concurrent requests, partial provisioning repair, rollback, live privilege escalation rejection, revoked/suspended state preserved, browser inserts denied.",
      );
    } finally {
      await Promise.all(pools.map((pool) => pool.close()));
      await owner.close();
    }
  });
}
void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
