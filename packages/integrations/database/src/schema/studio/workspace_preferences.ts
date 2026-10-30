// Maintained table DDL. SQL migrations own grants, triggers, helpers and auth references.
import { sql } from "drizzle-orm";
import {
  check,
  jsonb,
  primaryKey,
  pgPolicy,
  text,
  type PgTableExtraConfigValue,
  uuid,
} from "drizzle-orm/pg-core";
import { studio } from "../schemas";

export const studioWorkspacePreferences = studio
  .table(
    "workspace_preferences",
    {
      user_id: uuid("user_id").notNull(),
      surface: text("surface").notNull(),
      preferences: jsonb("preferences")
        .notNull()
        .default(sql.raw("'{}'::jsonb")),
    },
    (t): PgTableExtraConfigValue[] => [
      pgPolicy("preferences_create_owned", {
        as: "permissive",
        for: "insert",
        to: ["authenticated"],
        withCheck: sql.raw(
          "((user_id = auth.uid()) AND exists(select 1 from iam.current_capabilities where capability_key = (('studio.'::text || surface) || '.create'::text)))",
        ),
      }),
      pgPolicy("preferences_read_owned", {
        as: "permissive",
        for: "select",
        to: ["authenticated"],
        using: sql.raw(
          "((user_id = auth.uid()) AND exists(select 1 from iam.current_capabilities where capability_key = (('studio.'::text || surface) || '.read'::text)))",
        ),
      }),
      pgPolicy("preferences_update_owned", {
        as: "permissive",
        for: "update",
        to: ["authenticated"],
        using: sql.raw(
          "((user_id = auth.uid()) AND exists(select 1 from iam.current_capabilities where capability_key = (('studio.'::text || surface) || '.update'::text)))",
        ),
        withCheck: sql.raw(
          "((user_id = auth.uid()) AND exists(select 1 from iam.current_capabilities where capability_key = (('studio.'::text || surface) || '.update'::text)))",
        ),
      }),
      primaryKey({
        name: "workspace_preferences_pkey",
        columns: [t["user_id"], t["surface"]],
      }),
      check(
        "workspace_preferences_preferences_check",
        sql.raw(
          "((jsonb_typeof(preferences) = 'object'::text) AND (length((preferences)::text) <= 2000))",
        ),
      ),
      check(
        "workspace_preferences_surface_check",
        sql.raw("(surface = ANY (ARRAY['files'::text, 'scratchpad'::text]))"),
      ),
    ],
  )
  .enableRLS();
