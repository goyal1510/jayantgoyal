import "server-only";
import { sql } from "drizzle-orm";
import { withPublicBackendDatabase } from "@jayantgoyal/web-auth/database";
import type { DataResult } from "@jayantgoyal/web-auth/data";

/** Atomic capped counter; the Portfolio login can write only abuse-control state. */
export async function consumeRateLimit(
  keyHash: string,
): Promise<DataResult<boolean>> {
  if (!/^[a-f0-9]{64}$/.test(keyHash))
    return {
      data: null,
      error: { code: "P0001", message: "Invalid rate-limit key." },
    };
  try {
    const data = await withPublicBackendDatabase(async (tx) => {
      const [row] =
        await tx.execute(sql`with instant as materialized(select clock_timestamp() as at), saved as (
        insert into portfolio.contact_rate_limits(key_hash,attempts,reset_at,updated_at)
        select ${keyHash},1,at+interval '15 minutes',at from instant
        on conflict(key_hash) do update set
          attempts=case when portfolio.contact_rate_limits.reset_at <= excluded.updated_at then 1 when portfolio.contact_rate_limits.attempts >= 5 then 6 else portfolio.contact_rate_limits.attempts+1 end,
          reset_at=case when portfolio.contact_rate_limits.reset_at <= excluded.updated_at then excluded.reset_at else portfolio.contact_rate_limits.reset_at end,
          updated_at=excluded.updated_at returning attempts
      ) select attempts <= 5 as allowed from saved`);
      return Boolean(row!.allowed);
    });
    return { data, error: null };
  } catch {
    return {
      data: null,
      error: {
        code: "XX000",
        message: "Unable to enforce contact rate limit.",
      },
    };
  }
}
