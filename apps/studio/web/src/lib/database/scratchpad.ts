import { uuidV7Default } from "@jayantgoyal/database";
import { sql } from "drizzle-orm";
import {
  databaseError,
  requireCapability,
  type DatabaseTransaction,
} from "@jayantgoyal/database";

/** Serialize first-board creation so one default and its statuses are committed together. */
export async function createBoard(
  tx: DatabaseTransaction,
  user: string,
  name: unknown,
) {
  await requireCapability(tx, "studio.scratchpad.create");
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${user},0))`,
  );
  const [board] = await tx.execute(
    sql`insert into studio.scratchpad_boards(user_id,name,is_default) values(${user}::uuid,${name},not exists(select 1 from studio.scratchpad_boards where user_id=${user}::uuid)) returning id`,
  );
  await tx.execute(
    sql`insert into studio.scratchpad_statuses(user_id,board_id,name,color,position) select ${user}::uuid,${board!.id}::uuid,s.name,s.color,s.position from(values('Inbox','sage',0),('In progress','blue',100),('Done','lavender',200)) s(name,color,position)`,
  );
  return board!.id;
}

/** Keep optimistic concurrency and all card children in the caller's transaction. */
export async function saveCard(
  tx: DatabaseTransaction,
  user: string,
  a: Record<string, unknown>,
) {
  const links = a.p_links,
    files = a.p_files ?? [],
    tags = a.p_tags ?? [];
  if (
    typeof a.p_title !== "string" ||
    a.p_title.length > 140 ||
    typeof a.p_content !== "string" ||
    a.p_content.length > 100000 ||
    !["text", "code"].includes(String(a.p_entry_type)) ||
    String(a.p_language ?? "").length > 40 ||
    typeof a.p_position !== "number" ||
    a.p_position < 0
  )
    databaseError("22023");
  if (
    !Array.isArray(links) ||
    !Array.isArray(files) ||
    !Array.isArray(tags) ||
    links.length > 20 ||
    files.length > 20 ||
    tags.length > 20
  )
    databaseError("22023");
  if (a.p_due_time != null) {
    const [zone] = await tx.execute(
      sql`select exists(select 1 from pg_catalog.pg_timezone_names where name=${a.p_due_timezone}) as valid`,
    );
    if (!a.p_due_date || !a.p_due_timezone || !zone!.valid)
      databaseError("22023");
  }
  const [invalidTags] = await tx.execute(
    sql`select exists(select 1 from unnest(${sql.param(tags)}::uuid[]) requested(id) where not exists(select 1 from studio.scratchpad_tags where id=requested.id and board_id=${a.p_board_id}::uuid and user_id=${user}::uuid)) as invalid`,
  );
  if (invalidTags!.invalid) databaseError("22023");
  const language = a.p_entry_type === "code" ? a.p_language : null;
  const zone = a.p_due_time != null ? a.p_due_timezone : null;
  let row;
  if (a.p_id == null || a.p_expected == null) {
    await requireCapability(tx, "studio.scratchpad.create");
    [row] = await tx.execute(
      sql`with saved as (insert into studio.scratchpad_entries(id,user_id,board_id,status_id,title,content,entry_type,language,position,due_date,due_time,due_timezone) values(coalesce(${a.p_id ?? null}::uuid,${uuidV7Default}),${user}::uuid,${a.p_board_id}::uuid,${a.p_status_id}::uuid,${a.p_title},${a.p_content},${a.p_entry_type},${language},${a.p_position},${a.p_due_date ?? null}::date,${a.p_due_time ?? null}::time,${zone}) returning *) select to_jsonb(saved) as value from saved`,
    );
  } else {
    await requireCapability(tx, "studio.scratchpad.update");
    const [existing] = await tx.execute(
      sql`select updated_at is not distinct from ${a.p_expected}::timestamptz as matches from studio.scratchpad_entries where id=${a.p_id}::uuid and user_id=${user}::uuid for update`,
    );
    if (!existing) databaseError("P0002");
    if (!existing.matches) databaseError("40001");
    [row] = await tx.execute(
      sql`with saved as (update studio.scratchpad_entries set board_id=${a.p_board_id}::uuid,status_id=${a.p_status_id}::uuid,title=${a.p_title},content=${a.p_content},entry_type=${a.p_entry_type},language=${language},position=${a.p_position},updated_at=now(),due_date=${a.p_due_date ?? null}::date,due_time=${a.p_due_time ?? null}::time,due_timezone=${zone} where id=${a.p_id}::uuid and user_id=${user}::uuid returning *) select to_jsonb(saved) as value from saved`,
    );
  }
  const result = row!.value as { id: string; board_id: string };
  const [invalidFiles] = await tx.execute(
    sql`select exists(select 1 from unnest(${sql.param(files)}::uuid[]) requested(id) where not exists(select 1 from studio.file_entries where id=requested.id and user_id=${user}::uuid and not is_deleted and not is_directory)) as invalid`,
  );
  if (invalidFiles!.invalid) databaseError("22023");
  await tx.execute(
    sql`delete from studio.scratchpad_links where entry_id=${result.id}::uuid and user_id=${user}::uuid`,
  );
  // Preserve link order and duplicate/constraint behavior of the original command.
  for (const link of links)
    await tx.execute(
      sql`insert into studio.scratchpad_links(user_id,entry_id,url) values(${user}::uuid,${result.id}::uuid,${typeof link === "string" ? link : JSON.stringify(link)})`,
    );
  await tx.execute(
    sql`delete from studio.scratchpad_attachments where entry_id=${result.id}::uuid and user_id=${user}::uuid`,
  );
  await tx.execute(
    sql`insert into studio.scratchpad_attachments(user_id,entry_id,file_id) select ${user}::uuid,${result.id}::uuid,id from(select distinct unnest(${sql.param(files)}::uuid[]) id) files`,
  );
  await tx.execute(
    sql`delete from studio.scratchpad_card_tags where entry_id=${result.id}::uuid and user_id=${user}::uuid`,
  );
  await tx.execute(
    sql`insert into studio.scratchpad_card_tags(user_id,board_id,entry_id,tag_id) select ${user}::uuid,${result.board_id}::uuid,${result.id}::uuid,id from(select distinct unnest(${sql.param(tags)}::uuid[]) id) tags`,
  );
  return result;
}
