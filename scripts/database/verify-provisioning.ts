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
        "Provisioning passed: concurrent app requests, one profile/auth membership, revoked/suspended state preserved, browser inserts denied.",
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
