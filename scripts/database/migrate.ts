import { createDatabase } from "@jayantgoyal/database/node";
import { operatorConnection } from "./operator";
import { runMigrations } from "./migrations";

async function main() {
  if (!["--check", "--apply"].includes(process.argv[2] ?? ""))
    throw new Error("Use --check or --apply.");
  const connection = createDatabase(operatorConnection());
  try {
    const result = await runMigrations(
      connection,
      process.argv[2] === "--apply",
    );
    console.log(
      `Canonical project orwfvyditlguqvxvztkw: ${result.applied} applied, ${result.pending} pending, ${result.changed} applied now.`,
    );
  } finally {
    await connection.close();
  }
}
void main().catch(() => {
  console.error(
    "Migration verification/apply failed. Check project connectivity and immutable local/remote history; credentials and SQL values were not logged.",
  );
  process.exitCode = 1;
});
