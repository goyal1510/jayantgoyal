import "server-only";
import { sql } from "drizzle-orm";
import type { SupabaseClient } from "@supabase/supabase-js";
import { runData } from "@jayantgoyal/web-auth/data";
import { databaseError, requireCapability } from "@jayantgoyal/database";
import {
  lockFileTree,
  recountParents,
  validateFileType,
} from "@/lib/file-manager/integrity";
import { SPREADSHEET_SUFFIX, type SavedSpreadsheet } from "../document";

export type StoredSpreadsheet = SavedSpreadsheet & { storagePath: string };
const projection = sql`id,coalesce(display_name,file_name) as name,updated_at::text as revision,storage_path as "storagePath"`;

/** File Manager's existing ownership RLS and capabilities apply to every native workbook. */
export function readSpreadsheets(client: SupabaseClient, id?: string) {
  return runData(
    client,
    async (tx, user) => {
      await requireCapability(tx, "studio.files.read");
      return [
        ...(await tx.execute<StoredSpreadsheet & Record<string, unknown>>(sql`
      select ${projection} from studio.file_entries where user_id=${user}::uuid
      and not is_deleted and not is_directory and mime_type='application/json'
      and right(file_name,length(${SPREADSHEET_SUFFIX}))=${SPREADSHEET_SUFFIX}
      ${id ? sql`and id=${id}::uuid` : sql``}
      order by updated_at desc limit 100
    `)),
      ];
    },
    true,
  );
}

/** Swap an immutable object pointer under the same owner lock used by moves, trash, and restore. */
export function commitSpreadsheet(
  client: SupabaseClient,
  input: {
    id: string;
    name: string;
    revision: string | null;
    storagePath: string;
    bytes: number;
    parentId: string | null;
  },
) {
  return runData(
    client,
    async (tx, user) => {
      await requireCapability(tx, "studio.files.read");
      await requireCapability(tx, "studio.files.create");
      await requireCapability(
        tx,
        input.revision ? "studio.files.update" : "studio.files.create",
      );
      if (!input.storagePath.startsWith(`${user}/spreadsheets/`))
        databaseError("42501");
      await lockFileTree(tx, user);
      if (input.revision) {
        const [updated] = await tx.execute<
          StoredSpreadsheet & Record<string, unknown>
        >(sql`
        update studio.file_entries set display_name=${input.name},storage_path=${input.storagePath},
          size_bytes=${input.bytes},updated_at=clock_timestamp()
        where id=${input.id}::uuid and user_id=${user}::uuid and not is_deleted
          and mime_type='application/json' and right(file_name,length(${SPREADSHEET_SUFFIX}))=${SPREADSHEET_SUFFIX}
          and updated_at=${input.revision}::timestamptz returning ${projection}
      `);
        if (!updated) databaseError("40001");
        return updated;
      }
      const [parent] =
        await tx.execute(sql`select id,file_path from studio.file_entries where id=${input.parentId}::uuid
      and user_id=${user}::uuid and is_directory and not is_deleted`);
      if (!parent) databaseError("40001");
      await validateFileType(tx, {
        file_type: "code",
        mime_type: "application/json",
      });
      const [created] = await tx.execute<
        StoredSpreadsheet & Record<string, unknown>
      >(sql`
      insert into studio.file_entries(id,user_id,bucket_id,storage_path,original_filename,display_name,
        mime_type,size_bytes,file_path,file_name,file_type,parent_id)
      values(${input.id}::uuid,${user}::uuid,'studio-files',${input.storagePath},${input.name + SPREADSHEET_SUFFIX},
        ${input.name},'application/json',${input.bytes},${`${parent.file_path}${input.id}${SPREADSHEET_SUFFIX}`},
        ${input.id + SPREADSHEET_SUFFIX},'code',${input.parentId}::uuid) returning ${projection}
    `);
      await recountParents(tx, user, [input.parentId]);
      return created!;
    },
    true,
  );
}
