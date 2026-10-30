import { uuidV7Default } from "../expressions";
// Maintained table DDL. SQL migrations own grants, triggers, helpers and auth references.
import { sql } from "drizzle-orm";
import {
  check,
  index,
  primaryKey,
  pgPolicy,
  text,
  timestamp,
  type PgTableExtraConfigValue,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { studio } from "../schemas";

export const studioToolFavorites = studio
  .table(
    "tool_favorites",
    {
      id: uuid("id").notNull().default(uuidV7Default),
      user_id: uuid("user_id").notNull(),
      tool_id: text("tool_id").notNull(),
      created_at: timestamp("created_at", {
        withTimezone: true,
        mode: "string",
      })
        .notNull()
        .default(sql.raw("now()")),
    },
    (t): PgTableExtraConfigValue[] => [
      pgPolicy("tool_favorites_delete_owned", {
        as: "permissive",
        for: "delete",
        to: ["authenticated"],
        using: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.tools.delete'::text) AS has_capability))",
        ),
      }),
      pgPolicy("tool_favorites_insert_owned", {
        as: "permissive",
        for: "insert",
        to: ["authenticated"],
        withCheck: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.tools.create'::text) AS has_capability))",
        ),
      }),
      pgPolicy("tool_favorites_select_owned", {
        as: "permissive",
        for: "select",
        to: ["authenticated"],
        using: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.tools.read'::text) AS has_capability))",
        ),
      }),
      primaryKey({ name: "tool_favorites_pkey", columns: [t["id"]] }),
      unique("tool_favorites_user_tool_key").on(t.user_id, t.tool_id),
      check(
        "tool_favorites_tool_id_check",
        sql.raw("(length(TRIM(BOTH FROM tool_id)) > 0)"),
      ),
      index("idx_tool_favorites_user_created").using(
        "btree",
        t["user_id"].asc().nullsLast(),
        t["created_at"].desc().nullsFirst(),
      ),
    ],
  )
  .enableRLS();
