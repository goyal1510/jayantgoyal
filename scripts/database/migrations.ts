import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { sql } from "drizzle-orm";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import {
  createDatabase,
  type DatabaseTransaction,
} from "@jayantgoyal/database/node";

type Connection = ReturnType<typeof createDatabase>;
const config = {
  migrationsFolder: "drizzle",
  migrationsSchema: "drizzle",
  migrationsTable: "__drizzle_migrations",
};

/** Frozen legacy history is retained for provenance, never replayed by Drizzle. */
function legacyHistory() {
  const history = JSON.parse(
    readFileSync("drizzle/legacy-history.json", "utf8"),
  ) as { file: string; sha256: string }[];
  const actual = readdirSync("supabase/migrations")
    .filter((f) => f.endsWith(".sql"))
    .sort();
  if (JSON.stringify(actual) !== JSON.stringify(history.map((h) => h.file)))
    throw new Error(
      "Legacy migration history changed. Add new migrations under drizzle/.",
    );
  for (const entry of history) {
    const hash = createHash("sha256")
      .update(readFileSync(`supabase/migrations/${entry.file}`))
      .digest("hex");
    if (hash !== entry.sha256)
      throw new Error("An immutable legacy migration was modified.");
  }
  return history.map((h) => h.file.split("_")[0]!);
}

async function verifyBaseline(
  tx: DatabaseTransaction,
  versions: string[],
  initialize: boolean,
) {
  const [history] = await tx.execute(
    sql`select to_regclass('supabase_migrations.schema_migrations') is not null as present`,
  );
  if (!history!.present)
    throw new Error(
      "Existing Supabase history is required to baseline this database.",
    );
  const applied = await tx.execute(
    sql`select version from supabase_migrations.schema_migrations order by version`,
  );
  if (
    JSON.stringify(applied.map((r) => r.version)) !== JSON.stringify(versions)
  )
    throw new Error(
      "Supabase history differs from the frozen baseline; reconcile before migration.",
    );
  if (!initialize) return;
  const [tables] = await tx.execute(
    sql`select count(*)::int as count from pg_tables where schemaname in ('iam','studio','portfolio')`,
  );
  if (tables!.count !== 49)
    throw new Error("Existing database does not match the 49-table baseline.");
}

/** Validate full immutable history, serialize deployers, and atomically apply with Drizzle's migrator. */
export async function runMigrations(connection: Connection, apply: boolean) {
  const versions = legacyHistory();
  const migrations = readMigrationFiles(config);
  const journal = JSON.parse(
    readFileSync("drizzle/meta/_journal.json", "utf8"),
  );
  const files = readdirSync("drizzle")
    .filter((f) => f.endsWith(".sql"))
    .sort();
  if (
    JSON.stringify(files) !==
    JSON.stringify(
      journal.entries.map((e: { tag: string }) => `${e.tag}.sql`).sort(),
    )
  )
    throw new Error("Migration journal and SQL files differ.");
  for (let i = 0; i < migrations.length; i++) {
    if (
      journal.entries[i].idx !== i ||
      (i && migrations[i]!.folderMillis <= migrations[i - 1]!.folderMillis)
    )
      throw new Error("Migration order is invalid.");
    // Embedded transaction control can escape the atomic migration boundary.
    if (
      migrations[i]!.sql.some((statement) =>
        /^\s*(BEGIN|COMMIT|ROLLBACK)\s*;/im.test(statement),
      )
    )
      throw new Error("Migration SQL must not contain transaction control.");
  }
  return connection.db.transaction(async (tx) => {
    await tx.execute(
      sql`select set_config('lock_timeout','10000',true),set_config('statement_timeout','120000',true)`,
    );
    await tx.execute(sql`select pg_advisory_xact_lock(674382910)`);
    const [ledger] = await tx.execute(
      sql`select to_regclass('drizzle.__drizzle_migrations') is not null as present`,
    );
    const rows = ledger!.present
      ? await tx.execute(
          sql`select hash,created_at from drizzle.__drizzle_migrations order by created_at,id`,
        )
      : [];
    if (rows.length > migrations.length)
      throw new Error("Database migration history is ahead of this checkout.");
    for (let i = 0; i < rows.length; i++) {
      if (
        rows[i]!.hash !== migrations[i]!.hash ||
        Number(rows[i]!.created_at) !== migrations[i]!.folderMillis
      )
        throw new Error("Applied Drizzle migration was modified or reordered.");
    }
    await verifyBaseline(tx, versions, rows.length === 0);
    const pending = migrations.length - rows.length;
    if (apply && pending) {
      // Pinned postgres-js Drizzle transactions expose the same dialect/session used
      // by migrate(). Its nested transaction is a savepoint inside this lock boundary.
      await migrate(tx as unknown as PostgresJsDatabase, config);
    }
    if (apply) {
      await tx.execute(
        sql`revoke all on schema drizzle from public,anon,authenticated,service_role,jg_portfolio,jg_studio,jg_admin,jg_auth`,
      );
      await tx.execute(
        sql`revoke all on all tables in schema drizzle from public,anon,authenticated,service_role,jg_portfolio,jg_studio,jg_admin,jg_auth`,
      );
      await tx.execute(
        sql`revoke all on all sequences in schema drizzle from public,anon,authenticated,service_role,jg_portfolio,jg_studio,jg_admin,jg_auth`,
      );
    }
    return { applied: rows.length, pending, changed: apply ? pending : 0 };
  });
}
