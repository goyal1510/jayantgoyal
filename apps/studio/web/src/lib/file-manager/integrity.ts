import { sql } from "drizzle-orm";
import {
  databaseError,
  requireCapability,
  type DatabaseTransaction,
} from "@jayantgoyal/database";

/** All file mutations for one owner serialize before inspecting parent relationships. */
export async function lockFileTree(tx: DatabaseTransaction, user: string) {
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`files:${user}`},0))`,
  );
}

export async function validateFileType(
  tx: DatabaseTransaction,
  file: Record<string, unknown>,
) {
  const [row] =
    await tx.execute(sql`select exists(select 1 from studio.file_type_categories
    where type_name=${file.file_type} and (${file.mime_type}=any(allowed_mime_types) or '*'=any(allowed_mime_types))) as valid`);
  if (!row?.valid) databaseError("P0001");
}

/** Recount instead of incrementing: safe during rollout while old triggers still exist. */
export async function recountParents(
  tx: DatabaseTransaction,
  user: string,
  parents: unknown[],
) {
  const ids = [
    ...new Set(parents.filter((id): id is string => typeof id === "string")),
  ];
  if (!ids.length) return;
  await tx.execute(sql`update studio.file_entries parent set
    child_count=(select count(*) from studio.file_entries child where child.parent_id=parent.id and child.user_id=${user}::uuid and not child.is_deleted),
    updated_at=now()
    where parent.user_id=${user}::uuid and parent.is_directory and parent.id=any(${sql.param(ids)}::uuid[])`);
}

export async function authorizeSoftDelete(
  tx: DatabaseTransaction,
  before: Record<string, unknown>,
  after: Record<string, unknown>,
) {
  if (after.is_deleted === true && before.is_deleted !== true) {
    await requireCapability(tx, "studio.files.delete");
    after.deleted_at = sql`now()`;
  }
}
