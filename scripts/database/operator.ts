import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { projectRef } from "./linked";

/** Root credentials are operator-only; app runtime never loads this file. */
export function operatorConnection() {
  const local = existsSync(".env.database.local")
    ? parseEnv(readFileSync(".env.database.local", "utf8"))
    : {};
  const connectionString = local.DATABASE_URL ?? process.env.DATABASE_URL;
  if (!connectionString)
    throw new Error(
      "Set DATABASE_URL in .env.database.local for database administration.",
    );
  let url: URL;
  try {
    url = new URL(connectionString);
  } catch {
    throw new Error("Invalid operator database URL.");
  }
  if (
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    !(
      url.hostname === `db.${projectRef}.supabase.co` ||
      (url.hostname.endsWith(".pooler.supabase.com") &&
        decodeURIComponent(url.username).endsWith(`.${projectRef}`))
    )
  )
    throw new Error(
      "Operator database URL must target the canonical personal Supabase project.",
    );
  // Dashboard URLs often include sslmode. TLS is always verified by our driver;
  // accept only verification-compatible modes, then configure TLS explicitly.
  for (const key of [...url.searchParams.keys()]) {
    if (
      key === "sslmode" &&
      ["require", "verify-ca", "verify-full"].includes(
        url.searchParams.get(key)!,
      )
    )
      url.searchParams.delete(key);
    else throw new Error("Unsupported operator connection URL option.");
  }
  const caFile = local.DATABASE_CA_FILE ?? process.env.DATABASE_CA_FILE;
  return {
    connectionString: url.toString(),
    caCertificate: caFile ? readFileSync(caFile, "utf8") : undefined,
  };
}
