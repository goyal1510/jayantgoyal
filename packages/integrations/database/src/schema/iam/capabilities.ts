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
} from "drizzle-orm/pg-core";
import { iam } from "../schemas";
import { iamProducts } from "../iam/products";

export const iamCapabilities = iam
  .table(
    "capabilities",
    {
      key: text("key").notNull(),
      product_key: text("product_key").notNull(),
      resource: text("resource").notNull(),
      action: text("action").notNull(),
      description: text("description").notNull().default(sql.raw("''::text")),
      is_sensitive: boolean("is_sensitive").notNull().default(sql.raw("false")),
      created_at: timestamp("created_at", {
        withTimezone: true,
        mode: "string",
      })
        .notNull()
        .default(sql.raw("now()")),
    },
    (t): PgTableExtraConfigValue[] => [
      pgPolicy("capabilities_admin_catalog", {
        for: "select",
        to: ["jg_admin"],
        using: sql`true`,
      }),
      pgPolicy("capabilities_select_authenticated", {
        as: "permissive",
        for: "select",
        to: ["authenticated"],
        using: sql.raw("true"),
      }),
      primaryKey({ name: "capabilities_pkey", columns: [t["key"]] }),
      check(
        "capabilities_action_check",
        sql.raw("(action ~ '^[a-z][a-z0-9_]*$'::text)"),
      ),
      check(
        "capabilities_key_check",
        sql.raw(
          "(key ~ '^[a-z][a-z0-9_]*\\.[a-z][a-z0-9_]*\\.[a-z][a-z0-9_]*$'::text)",
        ),
      ),
      check(
        "capabilities_key_parts_check",
        sql.raw(
          "(key = ((((product_key || '.'::text) || resource) || '.'::text) || action))",
        ),
      ),
      check(
        "capabilities_resource_check",
        sql.raw("(resource ~ '^[a-z][a-z0-9_]*$'::text)"),
      ),
      foreignKey({
        name: "capabilities_product_key_fkey",
        columns: [t["product_key"]],
        foreignColumns: [iamProducts["key"]],
      })
        .onDelete("cascade")
        .onUpdate("no action"),
      index("capabilities_product_key_idx").using(
        "btree",
        t["product_key"].asc().nullsLast(),
        t["key"].asc().nullsLast(),
      ),
    ],
  )
  .enableRLS();
