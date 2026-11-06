import { uuidV7Default } from "../expressions";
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

export const iamPolicyVersions = iam
  .table(
    "policy_versions",
    {
      id: uuid("id").notNull().default(uuidV7Default),
      product_key: text("product_key").notNull(),
      policy_key: text("policy_key").notNull(),
      version: text("version").notNull(),
      title: text("title").notNull().default(""),
      summary: text("summary").notNull().default(""),
      content: text("content").notNull().default(""),
      published_at: timestamp("published_at", {
        withTimezone: true,
        mode: "string",
      }),
      effective_at: timestamp("effective_at", {
        withTimezone: true,
        mode: "string",
      }).notNull(),
      is_required: boolean("is_required").notNull().default(sql.raw("true")),
      retired_at: timestamp("retired_at", {
        withTimezone: true,
        mode: "string",
      }),
      created_at: timestamp("created_at", {
        withTimezone: true,
        mode: "string",
      })
        .notNull()
        .default(sql.raw("now()")),
    },
    (t): PgTableExtraConfigValue[] => [
      pgPolicy("policy_versions_select_authenticated", {
        as: "permissive",
        for: "select",
        to: ["authenticated"],
        using: sql.raw(
          "published_at IS NOT NULL OR (select exists(select 1 from iam.current_capabilities where capability_key = 'admin.policies.manage'))",
        ),
      }),
      pgPolicy("policy_versions_public_read", {
        for: "select",
        to: ["anon"],
        using: sql.raw("published_at IS NOT NULL AND published_at <= now()"),
      }),
      pgPolicy("policy_versions_admin_read", {
        for: "select",
        to: ["jg_admin"],
        using: sql.raw(
          "(select exists(select 1 from iam.current_capabilities where capability_key = 'admin.policies.manage'))",
        ),
      }),
      pgPolicy("policy_versions_admin_insert", {
        for: "insert",
        to: ["jg_admin"],
        withCheck: sql.raw(
          "published_at IS NULL AND (select exists(select 1 from iam.current_capabilities where capability_key = 'admin.policies.manage'))",
        ),
      }),
      pgPolicy("policy_versions_admin_update_draft", {
        for: "update",
        to: ["jg_admin"],
        using: sql.raw(
          "published_at IS NULL AND (select exists(select 1 from iam.current_capabilities where capability_key = 'admin.policies.manage'))",
        ),
        withCheck: sql.raw(
          "(select exists(select 1 from iam.current_capabilities where capability_key = 'admin.policies.manage'))",
        ),
      }),
      check(
        "policy_versions_published_content_check",
        sql.raw(
          "published_at IS NULL OR (length(btrim(title)) > 0 AND length(btrim(content)) > 0)",
        ),
      ),
      primaryKey({ name: "policy_versions_pkey", columns: [t["id"]] }),
      unique("policy_versions_product_key_policy_key_version_key").on(
        t.product_key,
        t.policy_key,
        t.version,
      ),
      check(
        "policy_versions_key_check",
        sql.raw("(policy_key ~ '^[a-z][a-z0-9_]*$'::text)"),
      ),
      check(
        "policy_versions_retirement_check",
        sql.raw("((retired_at IS NULL) OR (retired_at > effective_at))"),
      ),
      check(
        "policy_versions_version_check",
        sql.raw("(NULLIF(btrim(version), ''::text) IS NOT NULL)"),
      ),
      foreignKey({
        name: "policy_versions_product_key_fkey",
        columns: [t["product_key"]],
        foreignColumns: [iamProducts["key"]],
      })
        .onDelete("cascade")
        .onUpdate("no action"),
      index("policy_versions_active_product_idx")
        .using(
          "btree",
          t["product_key"].asc().nullsLast(),
          t["policy_key"].asc().nullsLast(),
          t["effective_at"].desc().nullsFirst(),
        )
        .where(sql.raw("(retired_at IS NULL)")),
    ],
  )
  .enableRLS();
