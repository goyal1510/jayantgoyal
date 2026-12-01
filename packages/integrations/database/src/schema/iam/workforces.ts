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
import { iam } from "../schemas";

export const iamWorkforces = iam
  .table(
    "workforces",
    {
      id: uuid("id").notNull().default(uuidV7Default),
      key: text("key").notNull(),
      name: text("name").notNull(),
      status: text("status").notNull().default(sql.raw("'active'::text")),
      owner_user_id: uuid("owner_user_id").notNull(),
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
      pgPolicy("workforces_matrix_read", {
        for: "select",
        to: ["jg_admin"],
        using: sql`exists(select 1 from iam.current_capabilities where capability_key='admin.access.read')`,
      }),
      pgPolicy("workforces_select_members_or_access_reader", {
        as: "permissive",
        for: "select",
        to: ["authenticated"],
        using: sql.raw(
          "((EXISTS ( SELECT 1\n   FROM iam.workforce_memberships membership\n  WHERE ((membership.workforce_id = workforces.id) AND (membership.user_id = ( SELECT auth.uid() AS uid)) AND (membership.status = 'active'::text)))) OR ( SELECT exists(select 1 from iam.current_capabilities where capability_key='admin.access.read'::text) AS has_capability))",
        ),
      }),
      primaryKey({ name: "workforces_pkey", columns: [t["id"]] }),
      unique("workforces_key_key").on(t.key),
      check(
        "workforces_key_check",
        sql.raw("(key ~ '^[a-z][a-z0-9_-]*$'::text)"),
      ),
      check(
        "workforces_name_check",
        sql.raw("(NULLIF(btrim(name), ''::text) IS NOT NULL)"),
      ),
      check(
        "workforces_status_check",
        sql.raw("(status = ANY (ARRAY['active'::text, 'disabled'::text]))"),
      ),
      index("workforces_owner_user_idx").using(
        "btree",
        t["owner_user_id"].asc().nullsLast(),
      ),
    ],
  )
  .enableRLS();
