// Maintained table DDL. SQL migrations own grants, triggers, helpers and auth references.
import { sql } from "drizzle-orm";
import {
  check,
  jsonb,
  primaryKey,
  pgPolicy,
  text,
  timestamp,
  type PgTableExtraConfigValue,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { portfolio } from "../schemas";

export const portfolioAbout = portfolio
  .table(
    "about",
    {
      id: uuid("id").notNull().default(sql.raw("foundation.uuid_v7()")),
      summary: text("summary").notNull(),
      personal: jsonb("personal").notNull().default(sql.raw("'[]'::jsonb")),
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
        .default(sql.raw("now()")),
      headline: text("headline").notNull(),
      objective: text("objective").notNull(),
      principles: jsonb("principles").notNull().default(sql.raw("'[]'::jsonb")),
      story: text("story").array().notNull().default(sql.raw("'{}'::text[]")),
    },
    (t): PgTableExtraConfigValue[] => [
      pgPolicy("Admin content create", {
        as: "permissive",
        for: "insert",
        to: ["authenticated"],
        withCheck: sql.raw(
          "( SELECT iam_private.has_capability('portfolio.content.create'::text) AS has_capability)",
        ),
      }),
      pgPolicy("Admin content delete", {
        as: "permissive",
        for: "delete",
        to: ["authenticated"],
        using: sql.raw(
          "( SELECT iam_private.has_capability('portfolio.content.delete'::text) AS has_capability)",
        ),
      }),
      pgPolicy("Admin content read", {
        as: "permissive",
        for: "select",
        to: ["authenticated"],
        using: sql.raw(
          "( SELECT iam_private.has_capability('portfolio.content.read'::text) AS has_capability)",
        ),
      }),
      pgPolicy("Admin content update", {
        as: "permissive",
        for: "update",
        to: ["authenticated"],
        using: sql.raw(
          "( SELECT iam_private.has_capability('portfolio.content.update'::text) AS has_capability)",
        ),
        withCheck: sql.raw(
          "( SELECT iam_private.has_capability('portfolio.content.update'::text) AS has_capability)",
        ),
      }),
      pgPolicy("Public read access", {
        as: "permissive",
        for: "select",
        to: ["public"],
        using: sql.raw("true"),
      }),
      primaryKey({ name: "about_pkey", columns: [t["id"]] }),
      check(
        "about_personal_shape_check",
        sql.raw(
          "portfolio.is_exact_text_object_array(personal, ARRAY['label'::text, 'value'::text])",
        ),
      ),
      check(
        "about_principles_shape_check",
        sql.raw(
          "portfolio.is_exact_text_object_array(principles, ARRAY['title'::text, 'copy'::text])",
        ),
      ),
      check(
        "about_required_copy_nonblank_check",
        sql.raw(
          "((btrim(summary) <> ''::text) AND (btrim(headline) <> ''::text) AND (btrim(objective) <> ''::text))",
        ),
      ),
      check(
        "about_story_items_check",
        sql.raw("foundation.is_nonblank_text_array(story)"),
      ),
      uniqueIndex("portfolio_about_singleton_key").using(
        "btree",
        sql.raw("(true)"),
      ),
    ],
  )
  .enableRLS();
