#!/usr/bin/env node
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const fixtures = join(root, "supabase/tests/studio-workspaces");
// This runner creates its own Unix-socket-only cluster. It never accepts a
// connection URL or writes to the linked Supabase project.
const bin =
  process.env.STUDIO_TEST_POSTGRES_BIN ?? "/usr/lib/postgresql/15/bin";
const workspace = mkdtempSync(join(tmpdir(), "studio-workspace-tests-"));
const data = join(workspace, "data");
let running = false;
function run(command, args) {
  const result = spawnSync(join(bin, command), args, { encoding: "utf8" });
  if (result.status !== 0)
    throw new Error(`${command} failed:\n${result.stderr}\n${result.stdout}`);
  return result.stdout;
}
const sqlArgs = [
  "-h",
  workspace,
  "-U",
  "postgres",
  "-d",
  "postgres",
  "-v",
  "ON_ERROR_STOP=1",
];
function file(path) {
  run("psql", [...sqlArgs, "-f", path]);
}
try {
  run("initdb", ["-D", data, "-U", "postgres", "--auth=trust", "--no-locale"]);
  run("pg_ctl", [
    "-D",
    data,
    "-l",
    join(workspace, "postgres.log"),
    "-o",
    `-k ${workspace} -c listen_addresses=''`,
    "-w",
    "start",
  ]);
  running = true;
  file(join(fixtures, "bootstrap.sql"));
  for (const schema of ["foundation", "iam_private", "iam", "studio"])
    file(join(root, `supabase/schemas/${schema}.sql`));
  file(join(fixtures, "fixture.sql"));
  const hasTags =
    run("psql", [
      ...sqlArgs,
      "-Atc",
      "select to_regclass('studio.scratchpad_tags') is not null",
    ]).trim() === "t";
  for (const test of [
    "directories",
    "trash",
    "finance",
    ...(hasTags ? [] : ["boards"]),
    "scratchpad-tags",
  ]) {
    file(join(fixtures, `${test}.sql`));
    console.log(`${test}: passed`);
  }
  console.log(
    "Workspace schema, ownership, exact balances, atomic saves and recovery passed locally.",
  );
} finally {
  if (running) run("pg_ctl", ["-D", data, "-w", "stop", "-m", "immediate"]);
  rmSync(workspace, { recursive: true, force: true });
}
