// Maintained table DDL. SQL migrations own grants, triggers, helpers and auth references.
import { sql } from "drizzle-orm";
import {
  check,
  primaryKey,
  pgPolicy,
  text,
  timestamp,
  type PgTableExtraConfigValue,
  uuid,
} from "drizzle-orm/pg-core";
import { iam } from "../schemas";

export const iamProfiles = iam
  .table(
    "profiles",
    {
      user_id: uuid("user_id").notNull(),
      first_name: text("first_name").notNull().default(sql.raw("''::text")),
      last_name: text("last_name").notNull().default(sql.raw("''::text")),
      avatar_url: text("avatar_url"),
      avatar_mode: text("avatar_mode")
        .notNull()
        .default(sql.raw("'provider'::text")),
      avatar_provider: text("avatar_provider"),
      avatar_storage_path: text("avatar_storage_path"),
      avatar_updated_at: timestamp("avatar_updated_at", {
        withTimezone: true,
        mode: "string",
      }),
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
      pgPolicy("profiles_provision_read_self", {
        for: "select",
        to: ["jg_admin", "jg_auth", "jg_studio"],
        using: sql.raw("user_id = (select auth.uid())"),
      }),
      pgPolicy("profiles_provision_self", {
        for: "insert",
        to: ["jg_admin", "jg_auth", "jg_studio"],
        withCheck: sql.raw("user_id = (select auth.uid())"),
      }),
      pgPolicy("profiles_backend_select", {
        as: "permissive",
        for: "select",
        to: ["jg_admin"],
        using: sql.raw(
          "(select exists(select 1 from iam.current_capabilities where capability_key='admin.users.read'::text))",
        ),
      }),

      pgPolicy("profiles_select_self_or_user_reader", {
        as: "permissive",
        for: "select",
        to: ["authenticated"],
        using: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) OR ( SELECT exists(select 1 from iam.current_capabilities where capability_key='admin.users.read'::text) AS has_capability))",
        ),
      }),
      pgPolicy("profiles_update_self", {
        as: "permissive",
        for: "update",
        to: ["authenticated"],
        using: sql.raw("(user_id = ( SELECT auth.uid() AS uid))"),
        withCheck: sql.raw("(user_id = ( SELECT auth.uid() AS uid))"),
      }),
      primaryKey({ name: "profiles_pkey", columns: [t["user_id"]] }),
      check(
        "profiles_avatar_mode_check",
        sql.raw(
          "(avatar_mode = ANY (ARRAY['provider'::text, 'upload'::text, 'initials'::text]))",
        ),
      ),
      check(
        "profiles_avatar_upload_path_check",
        sql.raw(
          "((avatar_mode <> 'upload'::text) OR (NULLIF(btrim(avatar_storage_path), ''::text) IS NOT NULL))",
        ),
      ),
      check(
        "profiles_status_check",
        sql.raw(
          "(status = ANY (ARRAY['active'::text, 'suspended'::text, 'deactivated'::text]))",
        ),
      ),
    ],
  )
  .enableRLS();
