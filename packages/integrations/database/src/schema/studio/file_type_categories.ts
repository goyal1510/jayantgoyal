// Maintained table DDL. SQL migrations own grants, triggers, helpers and auth references.
import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  primaryKey,
  pgPolicy,
  text,
  timestamp,
  type PgTableExtraConfigValue,
} from "drizzle-orm/pg-core";
import { studio } from "../schemas";

export const studioFileTypeCategories = studio
  .table(
    "file_type_categories",
    {
      type_name: text("type_name").notNull(),
      display_name: text("display_name").notNull(),
      icon: text("icon"),
      allowed_mime_types: text("allowed_mime_types").array().notNull(),
      max_size_bytes: bigint("max_size_bytes", { mode: "bigint" }).default(
        sql.raw("104857600"),
      ),
      can_preview: boolean("can_preview").default(sql.raw("false")),
      created_at: timestamp("created_at", {
        withTimezone: true,
        mode: "string",
      }).default(sql.raw("now()")),
      updated_at: timestamp("updated_at", {
        withTimezone: true,
        mode: "string",
      })
        .default(sql.raw("now()"))
        .$onUpdateFn(() => sql`now()`),
    },
    (t): PgTableExtraConfigValue[] => [
      pgPolicy("file_type_categories_select_members", {
        as: "permissive",
        for: "select",
        to: ["authenticated", "jg_studio"],
        using: sql.raw(
          "( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.files.read'::text) AS has_capability)",
        ),
      }),
      primaryKey({
        name: "file_type_categories_pkey",
        columns: [t["type_name"]],
      }),
    ],
  )
  .enableRLS();
