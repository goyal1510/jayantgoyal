import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, copyFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const projectRef = "orwfvyditlguqvxvztkw";

/** Fresh CLI link pins each hosted metadata query without retaining pooler secrets. */
export function withLinkedProject<T>(
  work: (query: (sql: string) => unknown, root: string) => T,
): T {
  if (
    process.env.SUPABASE_PROJECT_REF &&
    process.env.SUPABASE_PROJECT_REF !== projectRef
  )
    throw new Error("Unexpected Supabase project override.");
  const root = mkdtempSync(join(tmpdir(), "jayantgoyal-db-"));
  mkdirSync(join(root, "supabase"));
  copyFileSync("supabase/config.toml", join(root, "supabase/config.toml"));
  try {
    execFileSync("supabase", ["link", "--project-ref", projectRef, "--yes"], {
      cwd: root,
      stdio: "pipe",
    });
    const query = (sql: string) =>
      JSON.parse(
        execFileSync(
          "supabase",
          ["db", "query", "--linked", "--output-format", "json", sql],
          { cwd: root, encoding: "utf8", stdio: "pipe" },
        ),
      );
    return work(query, root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}
