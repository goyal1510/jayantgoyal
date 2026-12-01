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
import { iamRoles } from "../iam/roles";
import { iamWorkforceMemberships } from "../iam/workforce_memberships";

export const iamWorkforceRoleAssignments = iam
  .table(
    "workforce_role_assignments",
    {
      workforce_id: uuid("workforce_id").notNull(),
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
      pgPolicy("workforce_role_assignments_matrix_read", {
        for: "select",
        to: ["jg_admin"],
        using: sql`exists(select 1 from iam.current_capabilities where capability_key='admin.access.read')`,
      }),
      pgPolicy("workforce_role_assignments_select_self_or_access_reader", {
        as: "permissive",
        for: "select",
        to: ["authenticated"],
        using: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) OR ( SELECT exists(select 1 from iam.current_capabilities where capability_key='admin.access.read'::text) AS has_capability))",
        ),
      }),
      primaryKey({
        name: "workforce_role_assignments_pkey",
        columns: [t["workforce_id"], t["user_id"], t["role_key"]],
      }),
      check(
        "workforce_role_assignments_expiry_check",
        sql.raw("((expires_at IS NULL) OR (expires_at > assigned_at))"),
      ),
      foreignKey({
        name: "workforce_role_assignments_role_key_workforce_id_fkey",
        columns: [t["role_key"], t["workforce_id"]],
        foreignColumns: [iamRoles["key"], iamRoles["workforce_id"]],
      })
        .onDelete("cascade")
        .onUpdate("no action"),
      foreignKey({
        name: "workforce_role_assignments_workforce_id_user_id_fkey",
        columns: [t["workforce_id"], t["user_id"]],
        foreignColumns: [
          iamWorkforceMemberships["workforce_id"],
          iamWorkforceMemberships["user_id"],
        ],
      })
        .onDelete("cascade")
        .onUpdate("no action"),
      index("workforce_role_assignments_assigned_by_idx")
        .using("btree", t["assigned_by"].asc().nullsLast())
        .where(sql.raw("(assigned_by IS NOT NULL)")),
      index("workforce_role_assignments_role_idx").using(
        "btree",
        t["role_key"].asc().nullsLast(),
        t["workforce_id"].asc().nullsLast(),
      ),
      index("workforce_role_assignments_user_idx").using(
        "btree",
        t["user_id"].asc().nullsLast(),
        t["workforce_id"].asc().nullsLast(),
        t["role_key"].asc().nullsLast(),
      ),
    ],
  )
  .enableRLS();
