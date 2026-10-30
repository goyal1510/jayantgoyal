import { execFileSync } from "node:child_process";
import { readdirSync, writeFileSync, unlinkSync } from "node:fs";
import { checkpointDirectory, schemaChanges } from "./schema-state";

async function main() {
  const check = process.argv[2] === "--check";
  const name = process.argv[2];
  if (!check && (!name || !/^[a-z][a-z0-9_]+$/.test(name)))
    throw new Error("Usage: pnpm db:generate <change_name>|--check");
  const { current, statements } = await schemaChanges();
  if (!statements.length) {
    console.log("Maintained Drizzle schema matches its reviewed checkpoint.");
    return;
  }
  if (check)
    throw new Error(
      "Uncheckpointed schema changes: run pnpm db:generate <change_name> and review the SQL.",
    );
  const before = new Set(readdirSync("supabase/migrations"));
  execFileSync("supabase", ["migration", "new", name!], { stdio: "pipe" });
  const files = readdirSync("supabase/migrations").filter(
    (f) => !before.has(f),
  );
  if (files.length !== 1)
    throw new Error("Expected exactly one newly created Supabase migration.");
  const file = files[0]!;
  try {
    writeFileSync(
      `supabase/migrations/${file}`,
      "-- Generated from maintained Drizzle tables. Review SQL and append required security DDL.\nBEGIN;\n" +
        statements.join("\n") +
        "\nCOMMIT;\n",
    );
    writeFileSync(
      `${checkpointDirectory}/${file.split("_")[0]}.json`,
      JSON.stringify(current, null, 2) + "\n",
      { flag: "wx" },
    );
  } catch (error) {
    unlinkSync(`supabase/migrations/${file}`);
    throw error;
  }
  console.log(
    `Created supabase/migrations/${file}. Review destructive statements, backfills, grants, RLS and platform references before applying.`,
  );
}
void main().catch((error) => {
  console.error(
    error instanceof Error ? error.message : "Schema generation failed.",
  );
  process.exitCode = 1;
});
