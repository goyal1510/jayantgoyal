import { readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { checkpointDirectory, schemaChanges } from "./schema-state";

/** Generate reviewed SQL and a Kit-compatible journal; custom SQL uses the same ledger. */
async function main() {
  const check = process.argv[2] === "--check";
  const custom = process.argv[2] === "--custom";
  const name = process.argv[custom ? 3 : 2];
  if (!check && (!name || !/^[a-z][a-z0-9_]+$/.test(name)))
    throw new Error("Usage: pnpm db:generate [--custom] <change_name>|--check");
  const { current, statements } = await schemaChanges();
  if (custom && statements.length)
    throw new Error(
      "Generate pending schema changes before a custom migration.",
    );
  if (!statements.length && !custom) {
    console.log("Maintained Drizzle schema matches its reviewed checkpoint.");
    return;
  }
  if (check)
    throw new Error(
      "Uncheckpointed schema changes: run pnpm db:generate <change_name> and review SQL.",
    );
  const journalPath = `${checkpointDirectory}/_journal.json`;
  const journal = JSON.parse(readFileSync(journalPath, "utf8"));
  const idx = journal.entries.length;
  const prefix = String(idx).padStart(4, "0");
  const tag = `${prefix}_${name}`;
  const file = `drizzle/${tag}.sql`;
  const snapshot = `${checkpointDirectory}/${prefix}_snapshot.json`;
  const when = Math.max(Date.now(), journal.entries.at(-1).when + 1);
  const created: string[] = [];
  try {
    writeFileSync(
      file,
      custom
        ? "-- Add reviewed SQL here. Do not add BEGIN/COMMIT; the migrator owns the transaction.\n"
        : statements.join("\n--> statement-breakpoint\n") + "\n",
      { flag: "wx" },
    );
    created.push(file);
    writeFileSync(snapshot, JSON.stringify(current, null, 2) + "\n", {
      flag: "wx",
    });
    created.push(snapshot);
    journal.entries.push({ idx, version: "7", when, tag, breakpoints: true });
    writeFileSync(journalPath, JSON.stringify(journal, null, 2) + "\n");
  } catch (error) {
    for (const path of created) unlinkSync(path);
    throw error;
  }
  console.log(
    `Created ${file}. Review grants, RLS, backfills and destructive changes before applying.`,
  );
}
void main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Generation failed.");
  process.exitCode = 1;
});
