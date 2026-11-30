// Maintained table DDL. SQL migrations own grants, triggers, helpers and auth references.
import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  index,
  primaryKey,
  pgPolicy,
  text,
  timestamp,
  type PgTableExtraConfigValue,
  uuid,
} from "drizzle-orm/pg-core";
import { iam } from "../schemas";
import { iamProducts } from "../iam/products";

export const iamProductMemberships = iam
  .table(
    "product_memberships",
    {
      product_key: text("product_key").notNull(),
      user_id: uuid("user_id").notNull(),
      status: text("status").notNull().default(sql.raw("'active'::text")),
      valid_from: timestamp("valid_from", {
        withTimezone: true,
        mode: "string",
      })
        .notNull()
        .default(sql.raw("now()")),
      expires_at: timestamp("expires_at", {
        withTimezone: true,
        mode: "string",
      }),
      granted_by: uuid("granted_by"),
      granted_at: timestamp("granted_at", {
        withTimezone: true,
        mode: "string",
      })
        .notNull()
        .default(sql.raw("now()")),
      revoked_by: uuid("revoked_by"),
      revoked_at: timestamp("revoked_at", {
        withTimezone: true,
        mode: "string",
      }),
      updated_at: timestamp("updated_at", {
        withTimezone: true,
        mode: "string",
      })
        .notNull()
        .default(sql.raw("now()"))
        .$onUpdateFn(() => sql`now()`),
    },
    (t): PgTableExtraConfigValue[] => [
      pgPolicy("product_memberships_provision_read_self", {
        for: "select",
        to: ["jg_admin", "jg_auth", "jg_studio"],
        using: sql.raw("user_id = (select auth.uid())"),
      }),
      pgPolicy("product_memberships_provision_auth", {
        for: "insert",
        to: ["jg_admin", "jg_auth", "jg_studio"],
        withCheck: sql.raw(
          "user_id = (select auth.uid()) and product_key = 'auth'",
        ),
      }),
      pgPolicy("product_memberships_transaction_select", {
        as: "permissive",
        for: "select",
        to: ["jg_admin"],
        using: sql.raw(
          "product_key in ('admin','portfolio','studio') and user_id <> (select auth.uid()) and ((select exists(select 1 from iam.current_capabilities where capability_key='admin.users.create')) or (select exists(select 1 from iam.current_capabilities where capability_key='admin.users.update')) or (select exists(select 1 from iam.current_capabilities where capability_key='admin.users.delete')))",
        ),
      }),
      pgPolicy("product_memberships_transaction_insert", {
        as: "permissive",
        for: "insert",
        to: ["jg_admin"],
        withCheck: sql.raw(
          "product_key in ('admin','portfolio','studio') and user_id <> (select auth.uid()) and ((select exists(select 1 from iam.current_capabilities where capability_key='admin.users.create')) or (select exists(select 1 from iam.current_capabilities where capability_key='admin.users.update')) or (select exists(select 1 from iam.current_capabilities where capability_key='admin.users.delete')))",
        ),
      }),
      pgPolicy("product_memberships_transaction_update", {
        as: "permissive",
        for: "update",
        to: ["jg_admin"],
        using: sql.raw(
          "product_key in ('admin','portfolio','studio') and user_id <> (select auth.uid()) and ((select exists(select 1 from iam.current_capabilities where capability_key='admin.users.create')) or (select exists(select 1 from iam.current_capabilities where capability_key='admin.users.update')) or (select exists(select 1 from iam.current_capabilities where capability_key='admin.users.delete')))",
        ),
        withCheck: sql.raw(
          "product_key in ('admin','portfolio','studio') and user_id <> (select auth.uid()) and ((select exists(select 1 from iam.current_capabilities where capability_key='admin.users.create')) or (select exists(select 1 from iam.current_capabilities where capability_key='admin.users.update')) or (select exists(select 1 from iam.current_capabilities where capability_key='admin.users.delete')))",
        ),
      }),

      pgPolicy("product_memberships_backend_select", {
        as: "permissive",
        for: "select",
        to: ["jg_admin"],
        using: sql.raw(
          "(select exists(select 1 from iam.current_capabilities where capability_key='admin.users.read'::text))",
        ),
      }),

      pgPolicy("product_memberships_select_self_or_access_reader", {
        as: "permissive",
        for: "select",
        to: ["authenticated"],
        using: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) OR ( SELECT exists(select 1 from iam.current_capabilities where capability_key='admin.access.read'::text) AS has_capability))",
        ),
      }),
      primaryKey({
        name: "product_memberships_pkey",
        columns: [t["product_key"], t["user_id"]],
      }),
      check(
        "product_memberships_expiry_check",
        sql.raw("((expires_at IS NULL) OR (expires_at > valid_from))"),
      ),
      check(
        "product_memberships_revocation_check",
        sql.raw(
          "(((status = 'revoked'::text) AND (revoked_at IS NOT NULL)) OR ((status <> 'revoked'::text) AND (revoked_at IS NULL) AND (revoked_by IS NULL)))",
        ),
      ),
      check(
        "product_memberships_status_check",
        sql.raw(
          "(status = ANY (ARRAY['pending'::text, 'active'::text, 'suspended'::text, 'revoked'::text]))",
        ),
      ),
      foreignKey({
        name: "product_memberships_product_key_fkey",
        columns: [t["product_key"]],
        foreignColumns: [iamProducts["key"]],
      })
        .onDelete("cascade")
        .onUpdate("no action"),
      index("product_memberships_active_expiry_idx")
        .using("btree", t["expires_at"].asc().nullsLast())
        .where(
          sql.raw("((status = 'active'::text) AND (expires_at IS NOT NULL))"),
        ),
      index("product_memberships_granted_by_idx")
        .using("btree", t["granted_by"].asc().nullsLast())
        .where(sql.raw("(granted_by IS NOT NULL)")),
      index("product_memberships_revoked_by_idx")
        .using("btree", t["revoked_by"].asc().nullsLast())
        .where(sql.raw("(revoked_by IS NOT NULL)")),
      index("product_memberships_user_status_idx").using(
        "btree",
        t["user_id"].asc().nullsLast(),
        t["status"].asc().nullsLast(),
        t["product_key"].asc().nullsLast(),
      ),
    ],
  )
  .enableRLS();
