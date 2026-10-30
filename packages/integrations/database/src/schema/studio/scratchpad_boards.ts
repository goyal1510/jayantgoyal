import { uuidV7Default } from "../expressions";
// Maintained table DDL. SQL migrations own grants, triggers, helpers and auth references.
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  primaryKey,
  pgPolicy,
  text,
  timestamp,
  type PgTableExtraConfigValue,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { studio } from "../schemas";

export const studioScratchpadBoards = studio
  .table(
    "scratchpad_boards",
    {
      id: uuid("id").notNull().default(uuidV7Default),
      user_id: uuid("user_id").notNull(),
      name: text("name").notNull(),
      is_default: boolean("is_default").notNull().default(sql.raw("false")),
      created_at: timestamp("created_at", {
        withTimezone: true,
        mode: "string",
      })
        .notNull()
        .default(sql.raw("now()")),
    },
    (t): PgTableExtraConfigValue[] => [
      pgPolicy("scratchpad_create_owned", {
        as: "permissive",
        for: "insert",
        to: ["authenticated", "jg_studio"],
        withCheck: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.create'::text) AS has_capability))",
        ),
      }),
      pgPolicy("scratchpad_delete_owned", {
        as: "permissive",
        for: "delete",
        to: ["authenticated", "jg_studio"],
        using: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.delete'::text) AS has_capability))",
        ),
      }),
      pgPolicy("scratchpad_read_owned", {
        as: "permissive",
        for: "select",
        to: ["authenticated", "jg_studio"],
        using: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.read'::text) AS has_capability))",
        ),
      }),
      pgPolicy("scratchpad_update_owned", {
        as: "permissive",
        for: "update",
        to: ["authenticated", "jg_studio"],
        using: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.update'::text) AS has_capability))",
        ),
        withCheck: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.update'::text) AS has_capability))",
        ),
      }),
      primaryKey({ name: "scratchpad_boards_pkey", columns: [t["id"]] }),
      unique("scratchpad_boards_id_user_id_key").on(t.id, t.user_id),
      check(
        "scratchpad_boards_name_check",
        sql.raw(
          "((length(btrim(name)) >= 1) AND (length(btrim(name)) <= 120))",
        ),
      ),
      index("scratchpad_board_owner_order").using(
        "btree",
        t["user_id"].asc().nullsLast(),
        t["created_at"].asc().nullsLast(),
      ),
      uniqueIndex("scratchpad_default_board")
        .using("btree", t["user_id"].asc().nullsLast())
        .where(sql.raw("is_default")),
    ],
  )
  .enableRLS();
