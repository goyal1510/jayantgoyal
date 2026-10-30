import { uuidV7Default } from "../expressions";
// Maintained table DDL. SQL migrations own grants, triggers, helpers and auth references.
import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  primaryKey,
  pgPolicy,
  text,
  timestamp,
  type PgTableExtraConfigValue,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { studio } from "../schemas";

export const studioToolHistory = studio
  .table(
    "tool_history",
    {
      id: uuid("id").notNull().default(uuidV7Default),
      user_id: uuid("user_id").notNull(),
      tool_id: text("tool_id").notNull(),
      visited_at: timestamp("visited_at", {
        withTimezone: true,
        mode: "string",
      })
        .notNull()
        .default(sql.raw("now()")),
      visit_count: integer("visit_count").notNull().default(sql.raw("1")),
    },
    (t): PgTableExtraConfigValue[] => [
      pgPolicy("tool_history_delete_owned", {
        as: "permissive",
        for: "delete",
        to: ["authenticated"],
        using: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.tools.delete'::text) AS has_capability))",
        ),
      }),
      pgPolicy("tool_history_insert_owned", {
        as: "permissive",
        for: "insert",
        to: ["authenticated"],
        withCheck: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.tools.create'::text) AS has_capability))",
        ),
      }),
      pgPolicy("tool_history_select_owned", {
        as: "permissive",
        for: "select",
        to: ["authenticated"],
        using: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.tools.read'::text) AS has_capability))",
        ),
      }),
      pgPolicy("tool_history_update_owned", {
        as: "permissive",
        for: "update",
        to: ["authenticated"],
        using: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.tools.update'::text) AS has_capability))",
        ),
        withCheck: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.tools.update'::text) AS has_capability))",
        ),
      }),
      primaryKey({ name: "tool_history_pkey", columns: [t["id"]] }),
      unique("tool_history_user_tool_key").on(t.user_id, t.tool_id),
      check(
        "tool_history_tool_id_check",
        sql.raw("(length(TRIM(BOTH FROM tool_id)) > 0)"),
      ),
      check("tool_history_visit_count_check", sql.raw("(visit_count > 0)")),
      index("idx_tool_history_user_visited").using(
        "btree",
        t["user_id"].asc().nullsLast(),
        t["visited_at"].desc().nullsFirst(),
      ),
    ],
  )
  .enableRLS();
