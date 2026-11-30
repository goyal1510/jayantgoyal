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
import { iamProductMemberships } from "../iam/product_memberships";
import { iamRoles } from "../iam/roles";

export const iamProductRoleAssignments = iam
  .table(
    "product_role_assignments",
    {
      product_key: text("product_key").notNull(),
      user_id: uuid("user_id").notNull(),
      role_key: text("role_key").notNull(),
      assigned_by: uuid("assigned_by"),
      assigned_at: timestamp("assigned_at", {
        withTimezone: true,
        mode: "string",
      })
        .notNull()
        .default(sql.raw("now()")),
      expires_at: timestamp("expires_at", {
        withTimezone: true,
        mode: "string",
      }),
    },
    (t): PgTableExtraConfigValue[] => [
      pgPolicy("product_role_assignments_transaction_select", {
        as: "permissive",
        for: "select",
        to: ["jg_admin"],
        using: sql.raw(
          "product_key in ('admin','studio') and user_id <> (select auth.uid()) and ((select exists(select 1 from iam.current_capabilities where capability_key='admin.users.create')) or (select exists(select 1 from iam.current_capabilities where capability_key='admin.users.update')) or (select exists(select 1 from iam.current_capabilities where capability_key='admin.users.delete')))",
        ),
      }),
      pgPolicy("product_role_assignments_transaction_insert", {
        as: "permissive",
        for: "insert",
        to: ["jg_admin"],
        withCheck: sql.raw(
          "product_key in ('admin','studio') and user_id <> (select auth.uid()) and ((select exists(select 1 from iam.current_capabilities where capability_key='admin.users.create')) or (select exists(select 1 from iam.current_capabilities where capability_key='admin.users.update')) or (select exists(select 1 from iam.current_capabilities where capability_key='admin.users.delete')))",
        ),
      }),
      pgPolicy("product_role_assignments_transaction_delete", {
        as: "permissive",
        for: "delete",
        to: ["jg_admin"],
        using: sql.raw(
          "product_key in ('admin','studio') and user_id <> (select auth.uid()) and ((select exists(select 1 from iam.current_capabilities where capability_key='admin.users.create')) or (select exists(select 1 from iam.current_capabilities where capability_key='admin.users.update')) or (select exists(select 1 from iam.current_capabilities where capability_key='admin.users.delete')))",
        ),
      }),

      pgPolicy("product_role_assignments_backend_select", {
        as: "permissive",
        for: "select",
        to: ["jg_admin"],
        using: sql.raw(
          "(select exists(select 1 from iam.current_capabilities where capability_key='admin.users.read'::text))",
        ),
      }),

      pgPolicy("product_role_assignments_select_self_or_access_reader", {
        as: "permissive",
        for: "select",
        to: ["authenticated"],
        using: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) OR ( SELECT exists(select 1 from iam.current_capabilities where capability_key='admin.access.read'::text) AS has_capability))",
        ),
      }),
      primaryKey({
        name: "product_role_assignments_pkey",
        columns: [t["product_key"], t["user_id"], t["role_key"]],
      }),
      check(
        "product_role_assignments_expiry_check",
        sql.raw("((expires_at IS NULL) OR (expires_at > assigned_at))"),
      ),
      foreignKey({
        name: "product_role_assignments_product_key_user_id_fkey",
        columns: [t["product_key"], t["user_id"]],
        foreignColumns: [
          iamProductMemberships["product_key"],
          iamProductMemberships["user_id"],
        ],
      })
        .onDelete("cascade")
        .onUpdate("no action"),
      foreignKey({
        name: "product_role_assignments_role_key_product_key_fkey",
        columns: [t["role_key"], t["product_key"]],
        foreignColumns: [iamRoles["key"], iamRoles["product_key"]],
      })
        .onDelete("cascade")
        .onUpdate("no action"),
      index("product_role_assignments_assigned_by_idx")
        .using("btree", t["assigned_by"].asc().nullsLast())
        .where(sql.raw("(assigned_by IS NOT NULL)")),
      index("product_role_assignments_role_idx").using(
        "btree",
        t["role_key"].asc().nullsLast(),
        t["product_key"].asc().nullsLast(),
      ),
      index("product_role_assignments_user_idx").using(
        "btree",
        t["user_id"].asc().nullsLast(),
        t["product_key"].asc().nullsLast(),
        t["role_key"].asc().nullsLast(),
      ),
    ],
  )
  .enableRLS();
