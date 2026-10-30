import { sql } from "drizzle-orm";
import { databaseError, type DatabaseTransaction } from "@jayantgoyal/database";

/** Default boards and the final status remain protected under a transaction lock. */
export async function protectScratchpadDelete(
  tx: DatabaseTransaction,
  user: string,
  table: string,
  id: string,
) {
  if (table === "scratchpad_boards") {
    const [board] = await tx.execute(
      sql`select is_default from studio.scratchpad_boards where id=${id}::uuid and user_id=${user}::uuid for update`,
    );
    if (board?.is_default) databaseError("22023");
  } else if (table === "scratchpad_statuses") {
    const [status] = await tx.execute(
      sql`select board_id from studio.scratchpad_statuses where id=${id}::uuid and user_id=${user}::uuid`,
    );
    if (!status) return;
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${status.board_id}::text,3))`,
    );
    const [count] = await tx.execute(
      sql`select count(*)::integer as n from studio.scratchpad_statuses where board_id=${status.board_id}::uuid and user_id=${user}::uuid`,
    );
    if (Number(count?.n) <= 1) databaseError("22023");
  }
}
