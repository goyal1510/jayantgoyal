import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createRlsDatabase,
  type DatabaseIdentity,
  type DatabaseTransaction,
  type RuntimeProduct,
} from "@jayantgoyal/database";

const pools = new Map<RuntimeProduct, ReturnType<typeof createRlsDatabase>>();

function database(product: RuntimeProduct) {
  let pool = pools.get(product);
  if (!pool) {
    const connectionString = process.env.APP_DATABASE_URL;
    if (!connectionString)
      throw new Error("APP_DATABASE_URL is required for server data access.");
    pool = createRlsDatabase({
      product,
      connectionString,
      caCertificate: process.env.APP_DATABASE_CA_PEM,
    });
    pools.set(product, pool);
  }
  return pool;
}

const pendingIdentities = new WeakMap<
  SupabaseClient,
  Map<string, Promise<DatabaseIdentity>>
>();

/**
 * getSession supplies a token, not trusted identity. Both Auth's live getUser
 * and signature-verified getClaims validate that exact token before SQL sees it.
 * Concurrent checks share only in-flight work for the same client and token.
 * Completed results and failures are never cached; subsequent operations reverify.
 */
export async function verifyDatabaseIdentity(
  client: SupabaseClient,
): Promise<DatabaseIdentity> {
  const session = await client.auth.getSession();
  if (session.error || !session.data.session?.access_token)
    throw new Error("Unauthorized");
  const token = session.data.session.access_token;
  let pending = pendingIdentities.get(client);
  if (!pending) {
    pending = new Map();
    pendingIdentities.set(client, pending);
  }
  let verification = pending.get(token);
  if (!verification) {
    verification = verifyToken(client, token).finally(() => {
      pending.delete(token);
    });
    pending.set(token, verification);
  }
  return verification;
}

/** Share only in-flight work; never retain a verified identity after completion. */
async function verifyToken(
  client: SupabaseClient,
  token: string,
): Promise<DatabaseIdentity> {
  const [user, claims] = await Promise.all([
    client.auth.getUser(token),
    client.auth.getClaims(token),
  ]);
  const jwt = claims.data?.claims;
  if (
    user.error ||
    claims.error ||
    !user.data.user ||
    !jwt ||
    jwt.sub !== user.data.user.id ||
    jwt.role !== "authenticated" ||
    typeof jwt.exp !== "number" ||
    !Number.isFinite(jwt.exp) ||
    jwt.exp <= Date.now() / 1000
  ) {
    throw new Error("Unauthorized");
  }
  return { ...jwt, sub: user.data.user.id, role: "authenticated" };
}

/** Live verified user and existing RLS/IAM policies constrain every operation. */
export async function withUserDatabase<T>(
  product: Exclude<RuntimeProduct, "portfolio">,
  client: SupabaseClient,
  work: (tx: DatabaseTransaction, userId: string) => Promise<T>,
) {
  const identity = await verifyDatabaseIdentity(client);
  return database(product).run(identity, (tx) => work(tx, identity.sub));
}

/** Public content always runs as anon, even when the browser has an admin cookie. */
export function withPublicDatabase<T>(
  work: (tx: DatabaseTransaction) => Promise<T>,
) {
  return database("portfolio").run(null, work);
}

/** Close application pools when a standalone verification process finishes. */
export async function closeApplicationDatabases() {
  await Promise.all([...pools.values()].map((pool) => pool.close()));
  pools.clear();
}

/** Product comes from server configuration, never from an HTTP parameter. */
export function configuredProduct(): "admin" | "auth" | "studio" {
  const login = decodeURIComponent(
    new URL(process.env.APP_DATABASE_URL ?? "").username,
  ).split(".")[0];
  if (login === "jg_admin") return "admin";
  if (login === "jg_auth") return "auth";
  if (login === "jg_studio") return "studio";
  throw new Error("Expected a restricted authenticated application login.");
}
/** Backend-only grants retain live identity/capability checks without service_role. */
export async function withBackendDatabase<T>(
  product: Exclude<RuntimeProduct, "portfolio">,
  client: SupabaseClient,
  work: (tx: DatabaseTransaction, userId: string) => Promise<T>,
) {
  if (product !== "admin" && product !== "studio")
    throw new Error("No backend grant for this product.");
  const identity = await verifyDatabaseIdentity(client);
  return database(product).run(identity, (tx) => work(tx, identity.sub), true);
}

/** Server-only public abuse control; ordinary public reads still assume anon. */
export function withPublicBackendDatabase<T>(
  work: (tx: DatabaseTransaction) => Promise<T>,
) {
  return database("portfolio").run(null, work, true);
}
