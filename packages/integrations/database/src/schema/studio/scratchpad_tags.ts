import { uuidV7Default } from "../expressions";
// Maintained table DDL. SQL migrations own grants, triggers, helpers and auth references.
import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  index,
  integer,
  primaryKey,
  pgPolicy,
  text,
  type PgTableExtraConfigValue,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { studio } from "../schemas";
import { studioScratchpadBoards } from "../studio/scratchpad_boards";

export const studioScratchpadTags = studio
  .table(
    "scratchpad_tags",
    {
      id: uuid("id").notNull().default(uuidV7Default),
      user_id: uuid("user_id").notNull(),
      board_id: uuid("board_id").notNull(),
      name: text("name").notNull(),
      icon: text("icon").notNull().default(sql.raw("'folder'::text")),
      color: text("color").notNull().default(sql.raw("'sage'::text")),
      position: integer("position").notNull().default(sql.raw("0")),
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
      primaryKey({ name: "scratchpad_tags_pkey", columns: [t["id"]] }),
      unique("scratchpad_tags_id_board_id_user_id_key").on(
        t.id,
        t.board_id,
        t.user_id,
      ),
      check(
        "scratchpad_tags_name_check",
        sql.raw(
          "((length(btrim(name)) >= 1) AND (length(btrim(name)) <= 120))",
        ),
      ),
      foreignKey({
        name: "scratchpad_tags_board_id_user_id_fkey",
        columns: [t["board_id"], t["user_id"]],
        foreignColumns: [
          studioScratchpadBoards["id"],
          studioScratchpadBoards["user_id"],
        ],
      })
        .onDelete("cascade")
        .onUpdate("no action"),
      index("scratchpad_tag_order").using(
        "btree",
        t["user_id"].asc().nullsLast(),
        t["board_id"].asc().nullsLast(),
        t["position"].asc().nullsLast(),
      ),
    ],
  )
  .enableRLS();
