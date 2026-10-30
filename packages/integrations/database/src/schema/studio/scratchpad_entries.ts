import { uuidV7Default } from "../expressions";
// Maintained table DDL. SQL migrations own grants, triggers, helpers and auth references.
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  primaryKey,
  pgPolicy,
  text,
  time,
  timestamp,
  type PgTableExtraConfigValue,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { studio } from "../schemas";
import { studioScratchpadBoards } from "../studio/scratchpad_boards";
import { studioScratchpadStatuses } from "../studio/scratchpad_statuses";

export const studioScratchpadEntries = studio
  .table(
    "scratchpad_entries",
    {
      id: uuid("id").notNull().default(uuidV7Default),
      user_id: uuid("user_id").notNull(),
      content: text("content").notNull(),
      entry_type: text("entry_type").notNull(),
      language: text("language"),
      created_at: timestamp("created_at", {
        withTimezone: true,
        mode: "string",
      })
        .notNull()
        .default(sql.raw("now()")),
      updated_at: timestamp("updated_at", {
        withTimezone: true,
        mode: "string",
      })
        .notNull()
        .default(sql.raw("now()"))
        .$onUpdateFn(() => sql`now()`),
      board_id: uuid("board_id").notNull(),
      status_id: uuid("status_id").notNull(),
      title: text("title").notNull().default(sql.raw("'Untitled'::text")),
      position: integer("position").notNull().default(sql.raw("0")),
      archived: boolean("archived").notNull().default(sql.raw("false")),
      due_date: date("due_date", { mode: "string" }),
      due_time: time("due_time", { precision: 0 }),
      due_timezone: text("due_timezone"),
    },
    (t): PgTableExtraConfigValue[] => [
      pgPolicy("scratchpad_delete_owned", {
        as: "permissive",
        for: "delete",
        to: ["authenticated", "jg_studio"],
        using: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.delete'::text) AS has_capability))",
        ),
      }),
      pgPolicy("scratchpad_insert_owned", {
        as: "permissive",
        for: "insert",
        to: ["authenticated", "jg_studio"],
        withCheck: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.create'::text) AS has_capability))",
        ),
      }),
      pgPolicy("scratchpad_select_owned", {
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
      primaryKey({ name: "scratchpad_entries_pkey", columns: [t["id"]] }),
      unique("scratchpad_entries_board_owner_key").on(
        t.id,
        t.board_id,
        t.user_id,
      ),
      unique("scratchpad_entries_owner_key").on(t.id, t.user_id),
      check(
        "scratchpad_due_fields_check",
        sql.raw(
          "(((due_time IS NULL) AND (due_timezone IS NULL)) OR ((due_time IS NOT NULL) AND (due_date IS NOT NULL) AND (due_timezone IS NOT NULL) AND ((length(due_timezone) >= 1) AND (length(due_timezone) <= 100))))",
        ),
      ),
      check(
        "scratchpad_entries_title_check",
        sql.raw(
          "((length(btrim(title)) >= 1) AND (length(btrim(title)) <= 140))",
        ),
      ),
      check(
        "scratchpad_entries_type_check",
        sql.raw("(entry_type = ANY (ARRAY['text'::text, 'code'::text]))"),
      ),
      foreignKey({
        name: "scratchpad_entries_board_id_user_id_fkey",
        columns: [t["board_id"], t["user_id"]],
        foreignColumns: [
          studioScratchpadBoards["id"],
          studioScratchpadBoards["user_id"],
        ],
      })
        .onDelete("cascade")
        .onUpdate("no action"),
      foreignKey({
        name: "scratchpad_entries_status_id_board_id_user_id_fkey",
        columns: [t["status_id"], t["board_id"], t["user_id"]],
        foreignColumns: [
          studioScratchpadStatuses["id"],
          studioScratchpadStatuses["board_id"],
          studioScratchpadStatuses["user_id"],
        ],
      })
        .onDelete("no action")
        .onUpdate("no action"),
      index("idx_scratchpad_entries_created_at").using(
        "btree",
        t["created_at"].desc().nullsFirst(),
      ),
      index("idx_scratchpad_entries_user_created").using(
        "btree",
        t["user_id"].asc().nullsLast(),
        t["created_at"].desc().nullsFirst(),
      ),
      index("idx_scratchpad_entries_user_id").using(
        "btree",
        t["user_id"].asc().nullsLast(),
      ),
      index("scratchpad_board_cards").using(
        "btree",
        t["user_id"].asc().nullsLast(),
        t["board_id"].asc().nullsLast(),
        t["archived"].asc().nullsLast(),
        t["position"].asc().nullsLast(),
        t["created_at"].desc().nullsFirst(),
      ),
    ],
  )
  .enableRLS();
