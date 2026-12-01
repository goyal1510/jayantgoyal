// Maintained table DDL. SQL migrations own grants, triggers, helpers and auth references.
import { sql } from "drizzle-orm";
import {
  check,
  primaryKey,
  pgPolicy,
  text,
  timestamp,
  type PgTableExtraConfigValue,
} from "drizzle-orm/pg-core";
import { iam } from "../schemas";

export const iamProducts = iam
  .table(
    "products",
    {
      key: text("key").notNull(),
      name: text("name").notNull(),
      status: text("status").notNull().default(sql.raw("'active'::text")),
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
    },
    (t): PgTableExtraConfigValue[] => [
      pgPolicy("products_matrix_read", {
        for: "select",
        to: ["jg_admin"],
        using: sql`exists(select 1 from iam.current_capabilities where capability_key='admin.access.read')`,
      }),
      pgPolicy("products_select_authenticated", {
        as: "permissive",
        for: "select",
        to: ["authenticated"],
        using: sql.raw("true"),
      }),
      primaryKey({ name: "products_pkey", columns: [t["key"]] }),
      check("products_key_check", sql.raw("(key ~ '^[a-z][a-z0-9_]*$'::text)")),
      check(
        "products_name_check",
        sql.raw("(NULLIF(btrim(name), ''::text) IS NOT NULL)"),
      ),
      check(
        "products_status_check",
        sql.raw("(status = ANY (ARRAY['active'::text, 'disabled'::text]))"),
      ),
    ],
  )
  .enableRLS();
