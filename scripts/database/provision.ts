import { randomBytes } from "node:crypto";
import { chmodSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { sql } from "drizzle-orm";
import { createDatabase } from "@jayantgoyal/database/node";
import { operatorConnection } from "./operator";
import { projectRef } from "./linked";

/** Provision a new app login using the updated root operator credential. */
async function main() {
  const product = process.argv[2];
  if (!product || !["portfolio", "studio", "admin", "auth"].includes(product))
    throw new Error(
      "Usage: pnpm db:credentials:provision <portfolio|studio|admin|auth>",
    );
  const path = `apps/${product}/web/.env.local`;
  const existing = existsSync(path) ? readFileSync(path, "utf8") : "";
  if (/^APP_DATABASE_URL=\s*\S+/m.test(existing))
    throw new Error(
      "This app already has a database URL. No credential was changed.",
    );
  const options = operatorConnection(),
    endpoint = new URL(options.connectionString);
  if (!endpoint.hostname.endsWith(".pooler.supabase.com"))
    throw new Error(
      "Use the exact session-pooler endpoint in root DATABASE_URL for credential provisioning.",
    );
  const connection = createDatabase(options);
  try {
    const role = `jg_${product}`;
    const [state] = await connection.db.execute(
      sql`select rolname,rolsuper,rolbypassrls,rolpassword is not null as configured from pg_authid where rolname=${role}`,
    );
    if (!state || state.rolsuper || state.rolbypassrls)
      throw new Error("Apply and verify the restricted-login migration first.");
    if (state.configured)
      throw new Error(
        "This hosted login already has a password. Recover its secret or perform an explicit operator rotation.",
      );
    const password = randomBytes(32).toString("base64url");
    const url = new URL(`postgresql://${endpoint.hostname}:6543/postgres`);
    url.username = `${role}.${projectRef}`;
    url.password = password;
    const content = existing.replace(/^APP_DATABASE_URL=.*\n?/gm, "").trimEnd();
    // Whitelisted identifiers and generated base64url bytes cannot inject SQL.
    // Roll back the password if writing the private local env fails.
    await connection.db.transaction(async (tx) => {
      await tx.execute(sql.raw(`ALTER ROLE "${role}" PASSWORD '${password}'`));
      writeFileSync(path, `${content}\nAPP_DATABASE_URL=${url.toString()}\n`, {
        mode: 0o600,
      });
      chmodSync(path, 0o600);
    });
    console.log(
      `Provisioned ${role} using root DATABASE_URL; wrote only its restricted URL to ${path}. No secret was printed.`,
    );
  } finally {
    await connection.close();
  }
}
void main().catch((error) => {
  const safe =
    error instanceof Error &&
    /^(Usage:|This app already|This hosted login|Use the exact|Apply and verify|Set DATABASE_URL|Operator database URL)/.test(
      error.message,
    );
  console.error(
    safe
      ? error.message
      : "Credential provisioning failed. Check the root operator connection and role permissions. No secrets were logged.",
  );
  process.exitCode = 1;
});
