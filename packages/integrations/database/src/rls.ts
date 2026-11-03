import { observeTransaction } from "./transaction-observation";
import { provisionIdentity } from "./provision-identity";
import { sql } from "drizzle-orm";
import { createDatabase, type DatabaseOptions } from "./client";

export type DatabaseTransaction = Parameters<
  Parameters<ReturnType<typeof createDatabase>["db"]["transaction"]>[0]
>[0];
export type RuntimeProduct = "portfolio" | "studio" | "admin" | "auth";
export interface DatabaseIdentity {
  /** Must come from verification of the exact access token, never a header/body. */
  sub: string;
  role: "authenticated";
  [claim: string]: unknown;
}

/**
 * A restricted application login assumes anon/authenticated only inside a
 * transaction. SET LOCAL and claims are reset on commit, error and pool reuse.
 * The caller must verify the JWT before passing authenticated claims.
 */
export function createRlsDatabase(
  options: DatabaseOptions & { product: RuntimeProduct },
) {
  const connection = createDatabase(options);
  const login = `jg_${options.product}`;
  async function execute<T>(
    identity: DatabaseIdentity | null,
    work: (tx: DatabaseTransaction) => Promise<T>,
    backend = false,
  ) {
    if ((options.product === "portfolio") !== (identity === null)) {
      throw new Error("Invalid database identity for this application.");
    }
    return connection.db
      .transaction(async (tx) => {
        if (
          backend &&
          !["admin", "studio", "portfolio"].includes(options.product)
        )
          throw new Error("Invalid backend boundary.");
        const transactionRole = backend
          ? login
          : identity
            ? "authenticated"
            : "anon";
        // Validate the live login and install transaction-local settings in one round trip.
        // No application data is accessed until the returned role passes validation.
        const [role] = await tx.execute(sql`
        select r.rolname, r.rolsuper, r.rolbypassrls,
          pg_has_role(session_user, 'service_role', 'MEMBER') as elevated,
          exists(select 1 from pg_class c where c.relowner=r.oid and c.relkind='r' and c.relnamespace in
            (select oid from pg_namespace where nspname in ('iam','studio','portfolio'))) as owns_tables,
        set_config('role', ${identity ? login : transactionRole}, true),
        set_config('request.jwt.claims', ${JSON.stringify(identity ?? { role: "anon" })}, true),
        set_config('request.jwt.claim.sub', ${identity?.sub ?? ""}, true),
        set_config('request.jwt.claim.role', ${identity ? "authenticated" : "anon"}, true),
        set_config('statement_timeout', '10000', true),
        set_config('lock_timeout', '3000', true),
        set_config('search_path', '', true)
        from pg_roles r where r.rolname=session_user`);
        if (
          !role ||
          role.rolname !== login ||
          role.rolsuper ||
          role.rolbypassrls ||
          role.elevated ||
          role.owns_tables
        ) {
          throw new Error(
            "Application database login must be restricted and must not own application tables.",
          );
        }
        if (identity) {
          await provisionIdentity(tx, identity.sub);
          if (!backend)
            await tx.execute(
              sql`select set_config('role', ${transactionRole}, true)`,
            );
        }
        return work(tx);
      })
      .catch((error) => {
        // Driver exceptions contain SQL and bound values. Preserve SQLSTATE only.
        const wrapped = error && typeof error === "object" && "cause" in error;
        const cause = wrapped ? error.cause : error;
        const code =
          cause && typeof cause === "object" && "code" in cause
            ? String(cause.code)
            : null;
        if (wrapped || code)
          throw Object.assign(new Error("Database operation failed."), {
            code:
              code && (/^[0-9A-Z]{5}$/.test(code) || code === "PGRST116")
                ? code
                : "XX000",
          });
        throw error;
      });
  }
  function run<T>(
    identity: DatabaseIdentity | null,
    work: (tx: DatabaseTransaction) => Promise<T>,
    backend = false,
  ) {
    return observeTransaction(
      options.product,
      backend ? "backend" : identity ? "user" : "public",
      () => execute(identity, work, backend),
    );
  }
  return { run, close: connection.close };
}
