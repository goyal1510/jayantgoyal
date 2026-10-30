import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sql, eq } from "drizzle-orm";
import { createDatabase } from "@jayantgoyal/database/node";
import { studioFinanceAccounts } from "@jayantgoyal/database/schema";
import { withLocalPostgres } from "./local-postgres";
import { catalogQuery, checkCatalog, type CatalogColumn } from "./catalog";

const alice = "00000000-0000-4000-8000-000000000001";
const bob = "00000000-0000-4000-8000-000000000002";

async function main() {
  await withLocalPostgres(async (url, executeSql) => {
    executeSql(
      readFileSync("supabase/tests/studio-workspaces/fixture.sql", "utf8"),
    );
    const connection = createDatabase({ connectionString: url });
    try {
      checkCatalog([
        ...(await connection.db.execute<CatalogColumn>(catalogQuery)),
      ]);
      // This isolated local fixture deliberately assumes a PostgreSQL role. It
      // is not a production authentication adapter or a JWT verifier.
      const asUser = <T>(
        id: string,
        work: (
          tx: Parameters<Parameters<typeof connection.db.transaction>[0]>[0],
        ) => Promise<T>,
      ) =>
        connection.db.transaction(async (tx) => {
          await tx.execute(sql`set local role authenticated`);
          await tx.execute(
            sql`select set_config('request.jwt.claim.sub', ${id}, true)`,
          );
          return work(tx);
        });
      const insert = (userId: string) =>
        asUser(userId, async (tx) =>
          tx
            .insert(studioFinanceAccounts)
            .values({
              user_id: userId,
              name: "Private test account",
              kind: "bank",
              opening_minor: 12345n,
            })
            .returning(),
        );
      const [record] = await insert(alice);
      assert.ok(record);
      assert.equal(record.opening_minor, 12345n);
      const [large] = await connection.db
        .select({
          amount: sql`9007199254740993::bigint`.mapWith(
            studioFinanceAccounts.opening_minor,
          ),
        })
        .from(studioFinanceAccounts)
        .limit(1);
      assert.equal(large?.amount, 9007199254740993n);
      assert.equal(
        (await asUser(alice, (tx) => tx.select().from(studioFinanceAccounts)))
          .length,
        1,
      );
      assert.equal(
        (await asUser(bob, (tx) => tx.select().from(studioFinanceAccounts)))
          .length,
        0,
      );
      assert.equal(
        (
          await asUser(bob, (tx) =>
            tx
              .update(studioFinanceAccounts)
              .set({ name: "Denied" })
              .where(eq(studioFinanceAccounts.id, record.id))
              .returning(),
          )
        ).length,
        0,
      );
      assert.equal(
        (
          await asUser(bob, (tx) =>
            tx
              .delete(studioFinanceAccounts)
              .where(eq(studioFinanceAccounts.id, record.id))
              .returning(),
          )
        ).length,
        0,
      );
      await assert.rejects(
        asUser(bob, (tx) =>
          tx
            .insert(studioFinanceAccounts)
            .values({ user_id: alice, name: "Denied", kind: "bank" }),
        ),
      );
      await assert.rejects(
        asUser(alice, (tx) =>
          tx
            .update(studioFinanceAccounts)
            .set({ user_id: bob })
            .where(eq(studioFinanceAccounts.id, record.id)),
        ),
      );
      await assert.rejects(
        asUser(alice, async (tx) => {
          await tx
            .insert(studioFinanceAccounts)
            .values({ user_id: alice, name: "Rollback", kind: "bank" });
          throw new Error("rollback-test");
        }),
      );
      assert.equal(
        (await asUser(alice, (tx) => tx.select().from(studioFinanceAccounts)))
          .length,
        1,
      );
      assert.equal(
        (
          await connection.db.execute(
            sql`select current_user as role, nullif(current_setting('request.jwt.claim.sub', true), '') as subject`,
          )
        )[0]?.subject,
        null,
      );
      assert.equal(
        (await connection.db.execute(sql`select current_user as role`))[0]
          ?.role,
        "postgres",
      );
      await asUser(alice, (tx) =>
        tx
          .delete(studioFinanceAccounts)
          .where(eq(studioFinanceAccounts.id, record.id)),
      );
      console.log(
        "Drizzle CRUD, bigint precision, two-user RLS, rollback and pooled identity reset passed locally.",
      );
    } finally {
      await connection.close();
    }
  });
}

void main().catch((error) => {
  console.error(
    "Local ORM integration verification failed (synthetic local fixture only):",
    error instanceof Error ? error.message : "Unknown failure",
  );
  process.exitCode = 1;
});
