// Maintained table DDL. SQL migrations own grants, triggers, helpers and auth references.
import { sql } from "drizzle-orm";
import {
  foreignKey,
  index,
  primaryKey,
  pgPolicy,
  type PgTableExtraConfigValue,
  uuid,
} from "drizzle-orm/pg-core";
import { studio } from "../schemas";
import { studioScratchpadEntries } from "../studio/scratchpad_entries";
import { studioScratchpadTags } from "../studio/scratchpad_tags";

export const studioScratchpadCardTags = studio
  .table(
    "scratchpad_card_tags",
    {
      user_id: uuid("user_id").notNull(),
      board_id: uuid("board_id").notNull(),
      entry_id: uuid("entry_id").notNull(),
      tag_id: uuid("tag_id").notNull(),
    },
    (t): PgTableExtraConfigValue[] => [
      pgPolicy("scratchpad_tag_delete_owned", {
        as: "permissive",
        for: "delete",
        to: ["authenticated", "jg_studio"],
        using: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND (( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.update'::text) AS has_capability) OR ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.delete'::text) AS has_capability)))",
        ),
      }),
      pgPolicy("scratchpad_tag_insert_owned", {
        as: "permissive",
        for: "insert",
        to: ["authenticated", "jg_studio"],
        withCheck: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND (( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.create'::text) AS has_capability) OR ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.update'::text) AS has_capability)))",
        ),
      }),
      pgPolicy("scratchpad_tag_read_owned", {
        as: "permissive",
        for: "select",
        to: ["authenticated", "jg_studio"],
        using: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.read'::text) AS has_capability))",
        ),
      }),
      primaryKey({
        name: "scratchpad_card_tags_pkey",
        columns: [t["entry_id"], t["tag_id"]],
      }),
      foreignKey({
        name: "scratchpad_card_tags_entry_id_board_id_user_id_fkey",
        columns: [t["entry_id"], t["board_id"], t["user_id"]],
        foreignColumns: [
          studioScratchpadEntries["id"],
          studioScratchpadEntries["board_id"],
          studioScratchpadEntries["user_id"],
        ],
      })
        .onDelete("cascade")
        .onUpdate("no action"),
      foreignKey({
        name: "scratchpad_card_tags_tag_id_board_id_user_id_fkey",
        columns: [t["tag_id"], t["board_id"], t["user_id"]],
        foreignColumns: [
          studioScratchpadTags["id"],
          studioScratchpadTags["board_id"],
          studioScratchpadTags["user_id"],
        ],
      })
        .onDelete("cascade")
        .onUpdate("no action"),
      index("scratchpad_card_tag_owner").using(
        "btree",
        t["user_id"].asc().nullsLast(),
        t["board_id"].asc().nullsLast(),
        t["entry_id"].asc().nullsLast(),
      ),
      index("scratchpad_card_tag_reference").using(
        "btree",
        t["tag_id"].asc().nullsLast(),
        t["board_id"].asc().nullsLast(),
        t["user_id"].asc().nullsLast(),
      ),
    ],
  )
  .enableRLS();
