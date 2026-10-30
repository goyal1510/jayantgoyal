import { createHash } from "node:crypto";
import { removeBusinessFunctionsSql } from "./business-functions";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** Runs against a fresh loopback-only PostgreSQL cluster, never a hosted URL. */
export async function withLocalPostgres<T>(
  run: (url: string, executeSql: (sql: string) => void) => Promise<T>,
  options: { transition?: boolean } = {},
): Promise<T> {
  const bin =
    process.env.ORM_TEST_POSTGRES_BIN ??
    [
      "/opt/homebrew/opt/postgresql@17/bin",
      "/usr/lib/postgresql/18/bin",
      "/usr/lib/postgresql/17/bin",
      "/usr/lib/postgresql/16/bin",
      "/usr/lib/postgresql/15/bin",
    ].find((path) => existsSync(join(path, "initdb")));
  if (!bin)
    throw new Error(
      "Install PostgreSQL or set ORM_TEST_POSTGRES_BIN to its bin directory.",
    );
  const root = mkdtempSync(join(tmpdir(), "jayantgoyal-orm-"));
  const data = join(root, "data");
  const socket = createServer();
  await new Promise<void>((resolve, reject) => {
    socket.once("error", reject);
    socket.listen(0, "127.0.0.1", resolve);
  });
  const address = socket.address();
  if (!address || typeof address === "string")
    throw new Error("Cannot reserve local test port.");
  const port = address.port;
  await new Promise<void>((resolve) => socket.close(() => resolve()));
  let started = false;
  const execute = (command: string, args: string[], input?: string) =>
    execFileSync(join(bin, command), args, {
      encoding: "utf8",
      input,
      stdio: ["pipe", "pipe", "pipe"],
    });
  try {
    execute("initdb", [
      "-D",
      data,
      "-U",
      "postgres",
      "--auth=trust",
      "--no-locale",
    ]);
    execute("pg_ctl", [
      "-D",
      data,
      "-l",
      join(root, "postgres.log"),
      "-o",
      `-h 127.0.0.1 -k ${root} -p ${port}`,
      "-w",
      "start",
    ]);
    started = true;
    const url = `postgresql://postgres@127.0.0.1:${port}/postgres`;
    const sql = (input: string) =>
      execute("psql", [url, "-X", "-v", "ON_ERROR_STOP=1"], input);
    sql(readFileSync("supabase/tests/studio-workspaces/bootstrap.sql", "utf8"));
    sql(
      "create table auth.sessions(id uuid primary key, user_id uuid references auth.users(id));",
    );
    sql(
      readFileSync(
        "supabase/migrations/20261030074012_restricted_application_database_logins.sql",
        "utf8",
      ),
    );
    for (const schema of [
      "foundation",
      "iam_private",
      "iam",
      "studio",
      "portfolio",
    ]) {
      const source =
        options.transition === false
          ? `drizzle/baseline/${schema}.sql`
          : `supabase/schemas/${schema}.sql`;
      const snapshot = readFileSync(source, "utf8");
      if (options.transition === false) {
        const manifest = JSON.parse(
          readFileSync("drizzle/baseline/manifest.json", "utf8"),
        );
        if (
          createHash("sha256").update(snapshot).digest("hex") !==
          manifest.schemas[`${schema}.sql`]
        )
          throw new Error("Frozen migration baseline was modified.");
      }
      sql(snapshot);
    }
    // Global role/extension grants are absent from schema-scoped dumps. Reuse
    // the reviewed migration's native grants rather than duplicate their DDL.
    const grants = readFileSync(
      "supabase/migrations/20261030091112_restricted_backend_database_operations.sql",
      "utf8",
    ).split("-- Trusted backend logins")[1];
    if (grants)
      sql(
        "-- Trusted backend logins" +
          grants
            .replace("COMMIT;", "")
            .split("\n")
            .filter(
              (line) =>
                !/^GRANT EXECUTE ON FUNCTION (portfolio.save_section|iam.set_admin|studio.record_game)/.test(
                  line,
                ),
            )
            .join("\n"),
      );
    const transition = [
      "0001_business_transaction_permissions",
      "0002_experience_aggregate_permission",
    ]
      .map((name) => readFileSync(`drizzle/${name}.sql`, "utf8"))
      .join("\n");
    if (options.transition !== false) {
      // Current schema dumps omit auth/extension/global grants. Reuse reviewed grants.
      sql(
        transition
          .split("\n")
          .filter((line) => line.startsWith("GRANT "))
          .join("\n"),
      );
      sql(removeBusinessFunctionsSql);
    }
    return await run(url, (input) => {
      sql(input);
    });
  } catch (error) {
    // Never include a caller-supplied connection URL or hosted record in errors.
    if (error && typeof error === "object" && "stderr" in error) {
      throw new Error(
        `Local database setup failed: ${String(error.stderr).slice(-2500)}`,
      );
    }
    throw error;
  } finally {
    if (started)
      execute("pg_ctl", ["-D", data, "-w", "stop", "-m", "immediate"]);
    rmSync(root, { recursive: true, force: true });
  }
}
