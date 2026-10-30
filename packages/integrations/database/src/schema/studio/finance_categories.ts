import { uuidV7Default } from "../expressions";
// Maintained table DDL. SQL migrations own grants, triggers, helpers and auth references.
import { sql } from "drizzle-orm";
import {
  boolean,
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

export const studioFinanceCategories = studio
  .table(
    "finance_categories",
    {
      id: uuid("id").notNull().default(uuidV7Default),
      user_id: uuid("user_id").notNull(),
      parent_id: uuid("parent_id"),
      name: text("name").notNull(),
      kind: text("kind").notNull(),
      icon: text("icon").notNull().default(sql.raw("'tag'::text")),
      color: text("color").notNull().default(sql.raw("'sage'::text")),
      position: integer("position").notNull().default(sql.raw("0")),
      archived: boolean("archived").notNull().default(sql.raw("false")),
    },
    (t): PgTableExtraConfigValue[] => [
      pgPolicy("finance_create_owned", {
        as: "permissive",
        for: "insert",
        to: ["authenticated", "jg_studio"],
        withCheck: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.finance.create'::text) AS has_capability))",
        ),
      }),
      pgPolicy("finance_delete_owned", {
        as: "permissive",
        for: "delete",
        to: ["authenticated", "jg_studio"],
        using: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.finance.delete'::text) AS has_capability))",
        ),
      }),
      pgPolicy("finance_read_owned", {
        as: "permissive",
        for: "select",
        to: ["authenticated", "jg_studio"],
        using: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.finance.read'::text) AS has_capability))",
        ),
      }),
      pgPolicy("finance_update_owned", {
        as: "permissive",
        for: "update",
        to: ["authenticated", "jg_studio"],
        using: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.finance.update'::text) AS has_capability))",
        ),
        withCheck: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.finance.update'::text) AS has_capability))",
        ),
      }),
      primaryKey({ name: "finance_categories_pkey", columns: [t["id"]] }),
      unique("finance_categories_id_user_id_key").on(t.id, t.user_id),
      check(
        "finance_categories_kind_check",
        sql.raw("(kind = ANY (ARRAY['expense'::text, 'income'::text]))"),
      ),
      check(
        "finance_categories_name_check",
        sql.raw(
          "((length(btrim(name)) >= 1) AND (length(btrim(name)) <= 120))",
        ),
      ),
      foreignKey({
        name: "finance_categories_parent_id_user_id_fkey",
        columns: [t["parent_id"], t["user_id"]],
        foreignColumns: [t["id"], t["user_id"]],
      })
        .onDelete("no action")
        .onUpdate("no action"),
      index("finance_categories_parent").using(
        "btree",
        t["user_id"].asc().nullsLast(),
        t["parent_id"].asc().nullsLast(),
      ),
    ],
  )
  .enableRLS();
