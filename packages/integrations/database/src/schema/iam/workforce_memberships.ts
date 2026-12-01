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
import { iamWorkforces } from "../iam/workforces";

export const iamWorkforceMemberships = iam
  .table(
    "workforce_memberships",
    {
      workforce_id: uuid("workforce_id").notNull(),
      user_id: uuid("user_id").notNull(),
      status: text("status").notNull().default(sql.raw("'active'::text")),
      joined_at: timestamp("joined_at", { withTimezone: true, mode: "string" })
        .notNull()
        .default(sql.raw("now()")),
      expires_at: timestamp("expires_at", {
        withTimezone: true,
        mode: "string",
      }),
      granted_by: uuid("granted_by"),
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
      pgPolicy("workforce_memberships_matrix_read", {
        for: "select",
        to: ["jg_admin"],
        using: sql`exists(select 1 from iam.current_capabilities where capability_key='admin.access.read')`,
      }),
      pgPolicy("workforce_memberships_select_self_or_access_reader", {
        as: "permissive",
        for: "select",
        to: ["authenticated"],
        using: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) OR ( SELECT exists(select 1 from iam.current_capabilities where capability_key='admin.access.read'::text) AS has_capability))",
        ),
      }),
      primaryKey({
        name: "workforce_memberships_pkey",
        columns: [t["workforce_id"], t["user_id"]],
      }),
      check(
        "workforce_memberships_expiry_check",
        sql.raw("((expires_at IS NULL) OR (expires_at > joined_at))"),
      ),
      check(
        "workforce_memberships_revocation_check",
        sql.raw(
          "(((status = 'revoked'::text) AND (revoked_at IS NOT NULL)) OR ((status <> 'revoked'::text) AND (revoked_at IS NULL) AND (revoked_by IS NULL)))",
        ),
      ),
      check(
        "workforce_memberships_status_check",
        sql.raw(
          "(status = ANY (ARRAY['invited'::text, 'active'::text, 'suspended'::text, 'revoked'::text]))",
        ),
      ),
      foreignKey({
        name: "workforce_memberships_workforce_id_fkey",
        columns: [t["workforce_id"]],
        foreignColumns: [iamWorkforces["id"]],
      })
        .onDelete("cascade")
        .onUpdate("no action"),
      index("workforce_memberships_granted_by_idx")
        .using("btree", t["granted_by"].asc().nullsLast())
        .where(sql.raw("(granted_by IS NOT NULL)")),
      index("workforce_memberships_revoked_by_idx")
        .using("btree", t["revoked_by"].asc().nullsLast())
        .where(sql.raw("(revoked_by IS NOT NULL)")),
      index("workforce_memberships_user_status_idx").using(
        "btree",
        t["user_id"].asc().nullsLast(),
        t["status"].asc().nullsLast(),
        t["workforce_id"].asc().nullsLast(),
      ),
    ],
  )
  .enableRLS();
