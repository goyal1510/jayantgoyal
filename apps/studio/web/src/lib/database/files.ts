import {
  lockFileTree,
  recountParents,
  validateFileType,
} from "../file-manager/integrity";
import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import {
  databaseError,
  requireCapability,
  type DatabaseTransaction,
} from "@jayantgoyal/database";

type Args = Record<string, unknown>;
/** Files retain actor binding and live read capability even for path generation. */
export async function fileCommand(
  tx: DatabaseTransaction,
  user: string,
  command: string,
  a: Args,
) {
  if (a.p_user_id !== undefined && a.p_user_id !== user) databaseError("42501");
  await requireCapability(tx, "studio.files.read");
  if (command === "studio.generate_storage_path") {
    const extension = /\.([^.]+)$/.exec(String(a.p_file_name))?.[1];
    return `${user}/${randomUUID()}${extension ? `.${extension}` : ""}`;
  }
  if (command === "studio.get_file_by_path") {
    const rows = await tx.execute(
      sql`select to_jsonb(e) as value from studio.file_entries e where user_id=${user}::uuid and file_path=${a.p_file_path} and not is_deleted`,
    );
    return rows.map((r) => r.value);
  }
  if (command === "studio.list_directory") {
    const [directory] = await tx.execute(
      sql`select id from studio.file_entries where user_id=${user}::uuid and file_path=${a.p_directory_path ?? "/"} and is_directory and not is_deleted`,
    );
    if (!directory) databaseError("P0002");
    const rows = await tx.execute(
      sql`select to_jsonb(e) as value from (select id,file_path,file_name,display_name,mime_type,size_bytes,file_type,is_directory,child_count,created_at,updated_at from studio.file_entries where user_id=${user}::uuid and parent_id=${directory.id}::uuid and not is_deleted order by is_directory desc,file_name) e`,
    );
    return rows.map((r) => r.value);
  }
  if (command === "studio.create_directory_path") {
    await requireCapability(tx, "studio.files.create");
    await lockFileTree(tx, user);
    await validateFileType(tx, {
      file_type: "directory",
      mime_type: "inode/directory",
    });
    const parents: unknown[] = [];
    const path = String(a.p_directory_path);
    const parts = path.replace(/^\/+|\/+$/g, "").split("/");
    await tx.execute(
      sql`insert into studio.file_entries(user_id,bucket_id,file_path,file_name,display_name,mime_type,file_type,is_directory) values(${user}::uuid,'studio-files','/','','Root','inode/directory','directory',true) on conflict(user_id,file_path,is_deleted) where not is_deleted do nothing`,
    );
    const [root] = await tx.execute(
      sql`select id from studio.file_entries where user_id=${user}::uuid and file_path='/' and not is_deleted`,
    );
    if (!root) databaseError("42501");
    let parent = root.id,
      current = "/";
    if (!path || path === "/" || (parts.length === 1 && parts[0] === ""))
      return parent;
    for (const part of parts) {
      if (!part.trim()) databaseError("22023");
      current += `${part}/`;
      const [entry] = await tx.execute(
        sql`insert into studio.file_entries(user_id,bucket_id,file_path,file_name,display_name,mime_type,file_type,is_directory,parent_id) values(${user}::uuid,'studio-files',${current},${part},${part},'inode/directory','directory',true,${parent}::uuid) on conflict(user_id,file_path,is_deleted) where not is_deleted do update set updated_at=now() returning id`,
      );
      parents.push(parent);
      parent = entry!.id;
    }
    await recountParents(tx, user, parents);
    return parent;
  }
  const restore = command === "studio.restore_file";
  if (!restore && command !== "studio.soft_delete_file") databaseError("22023");
  await requireCapability(
    tx,
    restore ? "studio.files.update" : "studio.files.delete",
  );
  await lockFileTree(tx, user);
  const [item] = await tx.execute(
    sql`select * from studio.file_entries where id=${a.p_file_id}::uuid and user_id=${user}::uuid and is_deleted=${restore} for update`,
  );
  if (!item) {
    if (restore) databaseError("P0002");
    return false;
  }
  if (!restore) {
    if (item.file_path === "/") databaseError("22023");
    const changed = await tx.execute(sql`with recursive descendants as (
      select id from studio.file_entries where id=${item.id}::uuid and user_id=${user}::uuid
      union select child.id from studio.file_entries child join descendants parent on child.parent_id=parent.id where child.user_id=${user}::uuid
    ) update studio.file_entries set is_deleted=true,deleted_at=now(),updated_at=now() where user_id=${user}::uuid and not is_deleted and id in(select id from descendants) returning parent_id`);
    await recountParents(
      tx,
      user,
      changed.map((row) => row.parent_id),
    );
    return true;
  }
  const affected = await tx.execute(sql`with recursive ancestors as (
    select id,parent_id from studio.file_entries where id=${item.id}::uuid and user_id=${user}::uuid
    union select parent.id,parent.parent_id from studio.file_entries parent join ancestors child on child.parent_id=parent.id where parent.user_id=${user}::uuid
  ) select id from ancestors union select id from studio.file_entries where user_id=${user}::uuid and ${item.is_directory}::boolean and is_deleted and deleted_at=${item.deleted_at}::timestamptz and left(file_path,length(${item.file_path}::text))=${item.file_path}`);
  const ids = sql`${sql.param(affected.map((r) => r.id))}::uuid[]`;
  await tx.execute(
    sql`update studio.file_entries set is_deleted=false,deleted_at=null,updated_at=now() where user_id=${user}::uuid and id=any(${ids})`,
  );
  await tx.execute(
    sql`update studio.file_entries parent set child_count=(select count(*) from studio.file_entries child where child.parent_id=parent.id and not child.is_deleted),updated_at=now() where parent.user_id=${user}::uuid and parent.is_directory and (parent.id=any(${ids}) or parent.id in(select parent_id from studio.file_entries where id=any(${ids})))`,
  );
  return true;
}
