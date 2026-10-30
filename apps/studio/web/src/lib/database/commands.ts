import "server-only";
import { sql } from "drizzle-orm";
import type { SupabaseClient } from "@supabase/supabase-js";
import { runData } from "@jayantgoyal/web-auth/data";
import { requireCapability, databaseError } from "@jayantgoyal/database";
import { fileCommand } from "./files";
import { createBoard, saveCard } from "./scratchpad";
import { recordGameAction } from "./games";

const commands = [
  "studio.create_directory_path",
  "studio.generate_storage_path",
  "studio.get_file_by_path",
  "studio.list_directory",
  "studio.restore_file",
  "studio.soft_delete_file",
  "studio.create_scratchpad_board",
  "studio.save_scratchpad_card",
  "studio.finance_backup",
  "studio.record_game_action",
] as const;
type Command = (typeof commands)[number];
/** Internal command names preserve call-site contracts; no business SQL function is invoked. */
export function runStudioCommand<T = unknown>(
  client: SupabaseClient,
  name: Command,
  args: object = {},
  backend = false,
) {
  return runData<T>(
    client,
    async (tx, user) => {
      if (
        !commands.includes(name) ||
        backend !== (name === "studio.record_game_action")
      )
        databaseError("42501");
      const a = args as Record<string, unknown>;
      for (const key of ["p_user_id", "p_actor_user_id"])
        if (key in a && a[key] !== user) databaseError("42501");
      let result: unknown;
      if (name === "studio.record_game_action")
        result = await recordGameAction(tx, user, a);
      else if (name === "studio.create_scratchpad_board")
        result = await createBoard(tx, user, a.p_name);
      else if (name === "studio.save_scratchpad_card")
        result = await saveCard(tx, user, a);
      else if (name === "studio.finance_backup") {
        await requireCapability(tx, "studio.finance.read");
        const collections: Record<string, unknown> = {};
        // One statement preserves the STABLE routine's single-snapshot export semantics.
        const fields = [
          "finance_accounts",
          "finance_categories",
          "finance_transactions",
          "finance_budgets",
          "finance_settings",
        ].map(
          (table) =>
            sql`(select coalesce(jsonb_agg(to_jsonb(item) ${table === "finance_settings" ? sql`` : sql`order by id`}), '[]'::jsonb) from (select * from studio.${sql.identifier(table)} where user_id=${user}::uuid limit 100001) item) as ${sql.identifier(table)}`,
        );
        const [row] = await tx.execute(
          sql`select ${sql.join(fields, sql`, `)}`,
        );
        for (const [key, value] of Object.entries(row!)) {
          if ((value as unknown[]).length > 100000) databaseError("54000");
          collections[key] = value;
        }
        result = collections;
      } else result = await fileCommand(tx, user, name, a);
      return result as T;
    },
    backend ||
      [
        "studio.create_directory_path",
        "studio.restore_file",
        "studio.soft_delete_file",
        "studio.create_scratchpad_board",
        "studio.save_scratchpad_card",
      ].includes(name),
  );
}
