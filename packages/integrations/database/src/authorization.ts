import { sql } from "drizzle-orm";
import type { DatabaseTransaction } from "./rls";

/** Preserve SQLSTATE-based API error contracts without leaking SQL or values. */
export function databaseError(code: string): never {
  throw Object.assign(new Error("Database operation failed."), { code });
}

/** Recheck live IAM inside the same transaction as the protected mutation. */
export async function requireCapability(
  tx: DatabaseTransaction,
  capability: string,
) {
  const [row] = await tx.execute(
    sql`select exists(select 1 from iam.current_capabilities where capability_key=${capability}) as allowed`,
  );
  if (!row?.allowed) databaseError("42501");
}
