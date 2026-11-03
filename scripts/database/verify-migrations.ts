import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sql } from "drizzle-orm";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { createDatabase } from "@jayantgoyal/database/node";
import { runMigrations } from "./migrations";
import { withLocalPostgres } from "./local-postgres";

/** Application behavior stays in Drizzle; provider and extension routines are excluded. */
async function assertNoApplicationRoutines(
  connection: ReturnType<typeof createDatabase>,
) {
  const routines = await connection.db.execute(sql`
    select n.nspname,p.proname from pg_proc p
    join pg_namespace n on n.oid=p.pronamespace
    where n.nspname in ('foundation','iam','iam_private','studio','portfolio','public')
      and not exists(select 1 from pg_depend d where d.classid='pg_proc'::regclass
        and d.objid=p.oid and d.deptype='e')`);
  assert.equal(
    routines.length,
    0,
    "Application routines must not be reintroduced",
  );
  const triggers = await connection.db.execute(sql`
    select t.tgname from pg_trigger t join pg_class c on c.oid=t.tgrelid
    join pg_namespace n on n.oid=c.relnamespace
    where not t.tgisinternal
      and n.nspname in ('foundation','iam','iam_private','studio','portfolio')`);
  assert.equal(
    triggers.length,
    0,
    "Application triggers must not be reintroduced",
  );
}

/** Exercise the actual migrator against disposable Postgres, including atomic failure. */
async function main() {
  const migrationCount = readMigrationFiles({
    migrationsFolder: "drizzle",
  }).length;
  await withLocalPostgres(
    async (url, execute) => {
      const a = createDatabase({ connectionString: url });
      const b = createDatabase({ connectionString: url });
      try {
        await assert.rejects(
          runMigrations(a, true),
          /Supabase history is required/,
        );
        const legacy = JSON.parse(
          readFileSync("drizzle/legacy-history.json", "utf8"),
        ) as { file: string }[];
        execute(
          "create schema supabase_migrations; create table supabase_migrations.schema_migrations(version text primary key);",
        );
        await assert.rejects(runMigrations(a, true), /history differs/);
        for (const entry of legacy)
          await a.db.execute(
            sql`insert into supabase_migrations.schema_migrations values(${entry.file.split("_")[0]})`,
          );
        assert.equal((await runMigrations(a, false)).pending, migrationCount);
        assert.equal(
          (
            await a.db.execute(
              sql`select to_regclass('drizzle.__drizzle_migrations') as ledger`,
            )
          )[0]!.ledger,
          null,
        );
        // A conflict late in migration 1 must roll back its earlier policies and baseline ledger.
        execute(
          "create function iam_private.admin_target_exists(uuid) returns boolean language sql as $$ select false $$;",
        );
        await assert.rejects(runMigrations(a, true));
        assert.equal(
          (
            await a.db.execute(
              sql`select to_regclass('drizzle.__drizzle_migrations') as ledger`,
            )
          )[0]!.ledger,
          null,
        );
        assert.equal(
          (
            await a.db.execute(
              sql`select count(*)::int as n from pg_policies where policyname='contact_rate_limits_transaction_insert'`,
            )
          )[0]!.n,
          0,
        );
        execute("drop function iam_private.admin_target_exists(uuid)");
        const concurrent = await Promise.all([
          runMigrations(a, true),
          runMigrations(b, true),
        ]);
        assert.deepEqual(concurrent.map((r) => r.changed).sort(), [
          0,
          migrationCount,
        ]);
        assert.equal((await runMigrations(a, true)).pending, 0);
        await assertNoApplicationRoutines(a);
        // Catch new names too, not just the functions retired during migration.
        execute(
          "create function studio.unexpected_business_logic() returns int language sql as $$ select 1 $$",
        );
        await assert.rejects(
          assertNoApplicationRoutines(a),
          /Application routines/,
        );
        execute("drop function studio.unexpected_business_logic()");
        execute(
          "create trigger unexpected_business_trigger before update on iam.profiles for each row execute function pg_catalog.suppress_redundant_updates_trigger()",
        );
        await assert.rejects(
          assertNoApplicationRoutines(a),
          /Application triggers/,
        );
        execute("drop trigger unexpected_business_trigger on iam.profiles");
        await assertNoApplicationRoutines(a);
        await assert.rejects(
          a.db.transaction(async (tx) => {
            await tx.execute(sql`set local role authenticated`);
            await tx.execute(sql`delete from drizzle.__drizzle_migrations`);
          }),
        );
        execute(
          "insert into supabase_migrations.schema_migrations values('20990101000000')",
        );
        await assert.rejects(runMigrations(a, false), /history differs/);
        execute(
          "delete from supabase_migrations.schema_migrations where version='20990101000000'",
        );
        execute(
          "update drizzle.__drizzle_migrations set hash='tampered' where id=(select min(id) from drizzle.__drizzle_migrations)",
        );
        await assert.rejects(runMigrations(a, true), /modified or reordered/);
        console.log(
          "Drizzle migrator passed: baseline/history checks, read-only planning, atomic rollback, concurrent deploy serialization, idempotency, immutable hash validation.",
        );
      } finally {
        await a.close();
        await b.close();
      }
    },
    { transition: false },
  );
}
void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
