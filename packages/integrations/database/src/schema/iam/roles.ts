// Maintained table DDL. SQL migrations own grants, triggers, helpers and auth references.
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  foreignKey,
  index,
  primaryKey,
  pgPolicy,
  text,
  timestamp,
  type PgTableExtraConfigValue,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { iam } from "../schemas";
import { iamProducts } from "../iam/products";
import { iamWorkforces } from "../iam/workforces";

export const iamRoles = iam
  .table(
    "roles",
    {
      key: text("key").notNull(),
      name: text("name").notNull(),
      description: text("description").notNull().default(sql.raw("''::text")),
      scope_type: text("scope_type").notNull(),
      product_key: text("product_key"),
      workforce_id: uuid("workforce_id"),
      is_system: boolean("is_system").notNull().default(sql.raw("true")),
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
      pgPolicy("roles_admin_read", {
        for: "select",
        to: ["jg_admin"],
        using: sql`true`,
      }),
      pgPolicy("roles_admin_manage", {
        for: "all",
        to: ["jg_admin"],
        using: sql`not is_system and exists(select 1 from iam.current_capabilities where capability_key='admin.access.manage')`,
        withCheck: sql`not is_system and scope_type='product' and product_key in ('admin','studio') and exists(select 1 from iam.current_capabilities where capability_key='admin.access.manage')`,
      }),
      pgPolicy("roles_select_authenticated", {
        as: "permissive",
        for: "select",
        to: ["authenticated"],
        using: sql.raw("true"),
      }),
      primaryKey({ name: "roles_pkey", columns: [t["key"]] }),
      unique("roles_key_product_key_key").on(t.key, t.product_key),
      unique("roles_key_workforce_id_key").on(t.key, t.workforce_id),
      check(
        "roles_key_check",
        sql.raw("(key ~ '^[a-z][a-z0-9_]*\\.[a-z][a-z0-9_]*$'::text)"),
      ),
      check(
        "roles_name_check",
        sql.raw("(NULLIF(btrim(name), ''::text) IS NOT NULL)"),
      ),
      check(
        "roles_scope_check",
        sql.raw(
          "(((scope_type = 'product'::text) AND (product_key IS NOT NULL) AND (workforce_id IS NULL)) OR ((scope_type = 'workforce'::text) AND (product_key IS NULL) AND (workforce_id IS NOT NULL)))",
        ),
      ),
      check(
        "roles_scope_type_check",
        sql.raw(
          "(scope_type = ANY (ARRAY['product'::text, 'workforce'::text]))",
        ),
      ),
      foreignKey({
        name: "roles_product_key_fkey",
        columns: [t["product_key"]],
        foreignColumns: [iamProducts["key"]],
      })
        .onDelete("cascade")
        .onUpdate("no action"),
      foreignKey({
        name: "roles_workforce_id_fkey",
        columns: [t["workforce_id"]],
        foreignColumns: [iamWorkforces["id"]],
      })
        .onDelete("cascade")
        .onUpdate("no action"),
      index("roles_product_key_idx")
        .using("btree", t["product_key"].asc().nullsLast())
        .where(sql.raw("(product_key IS NOT NULL)")),
      index("roles_workforce_id_idx")
        .using("btree", t["workforce_id"].asc().nullsLast())
        .where(sql.raw("(workforce_id IS NOT NULL)")),
    ],
  )
  .enableRLS();
