import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { supabaseCa } from "./supabase-ca";
import * as schema from "./schema";

export interface DatabaseOptions {
  /** A server-owned PostgreSQL credential, never a browser or request value. */
  connectionString: string;
  maxConnections?: number;
  /** Optional trusted CA PEM, e.g. the project's downloaded database certificate. */
  caCertificate?: string;
}

/**
 * Creates a lazy Node PostgreSQL pool and Drizzle query client. The database
 * role determines privileges; this does not authenticate a Supabase user or
 * install JWT claims. Use the Supabase request client for existing user flows.
 * Call close() in scripts; keep one pool per long-lived application process.
 */
export function createDatabase({
  connectionString,
  maxConnections = 1,
  caCertificate,
}: DatabaseOptions) {
  let url: URL;
  try {
    url = new URL(connectionString);
  } catch {
    throw new Error("A valid PostgreSQL connection string is required.");
  }
  if (!["postgres:", "postgresql:"].includes(url.protocol)) {
    throw new Error("The database connection must use PostgreSQL.");
  }
  if (
    !Number.isInteger(maxConnections) ||
    maxConnections < 1 ||
    maxConnections > 10
  ) {
    throw new Error("Database pool size must be between 1 and 10.");
  }
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  // Query parameters must not override the TLS/host decisions below.
  if (
    [...url.searchParams.keys()].some((key) =>
      /^(?:ssl.*|host|port|user|password)$/i.test(key),
    )
  ) {
    throw new Error(
      "Put connection settings in the URL authority; TLS is configured by the adapter.",
    );
  }
  const supabaseHost =
    url.hostname.endsWith(".pooler.supabase.com") ||
    /^db\.[a-z0-9]{20}\.supabase\.co$/.test(url.hostname);
  const trustedCa = caCertificate ?? (supabaseHost ? supabaseCa : undefined);
  const client = postgres(connectionString, {
    max: maxConnections,
    prepare: false,
    connect_timeout: 10,
    idle_timeout: 20,
    ssl: local
      ? false
      : {
          rejectUnauthorized: true,
          ...(trustedCa ? { ca: trustedCa } : {}),
        },
    onnotice: () => {},
  });
  return {
    db: drizzle(client, { schema }),
    close: () => client.end({ timeout: 5 }),
  };
}
