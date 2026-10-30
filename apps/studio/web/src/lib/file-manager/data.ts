import "server-only";
import { sql } from "drizzle-orm";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  executeTable,
  type ApplicationTable,
  type TableOperation,
} from "@jayantgoyal/database";
import { queryData as baseQuery, runData } from "@jayantgoyal/web-auth/data";
import {
  authorizeSoftDelete,
  lockFileTree,
  recountParents,
  validateFileType,
} from "./integrity";

/** Preserve the existing data envelopes while replacing File Manager's trigger effects. */
export async function queryData<
  K extends ApplicationTable,
  O extends TableOperation,
>(client: SupabaseClient, table: K, options: O) {
  if (table !== "studio.file_entries" || !options.operation)
    return baseQuery(client, table, options);
  const result = await runData(
    client,
    async (tx, user) => {
      await lockFileTree(tx, user);
      const before =
        options.operation === "update" || options.operation === "delete"
          ? ((await executeTable(tx, "studio.file_entries", {
              filters: options.filters,
            })) as Record<string, unknown>[])
          : [];
      const parents: unknown[] = before.map((row) => row.parent_id);
      let values = options.values;
      if (values) {
        const input = Array.isArray(values) ? values : [values];
        const updated: Record<string, unknown>[] = input.map((row) => ({
          ...row,
          updated_at: sql`now()`,
        }));
        for (const row of updated) {
          parents.push((row as Record<string, unknown>).parent_id);
          const targets = options.operation === "update" ? before : [{}];
          for (const previous of targets) {
            const merged = { ...previous, ...row };
            await validateFileType(tx, merged);
            await authorizeSoftDelete(tx, previous, merged);
            if (merged.deleted_at !== undefined && merged.is_deleted === true)
              Object.assign(row, { deleted_at: merged.deleted_at });
          }
        }
        values = Array.isArray(values) ? updated : updated[0];
      }
      const data = await executeTable(tx, "studio.file_entries", {
        ...options,
        values,
      });
      await recountParents(tx, user, parents);
      return data;
    },
    true,
  );
  return result as Awaited<ReturnType<typeof baseQuery<K, O>>>;
}
