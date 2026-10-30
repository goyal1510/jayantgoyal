import {
  uuidV7Default,
  nonblankTextArray,
  exactTextObjectArray,
} from "../expressions";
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
      id: uuid("id").notNull().default(uuidV7Default),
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
        .default(sql.raw("now()"))
        .$onUpdateFn(() => sql`now()`),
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
          "( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.create'::text) AS has_capability)",
        ),
      }),
      pgPolicy("Admin content delete", {
        as: "permissive",
        for: "delete",
        to: ["authenticated"],
        using: sql.raw(
          "( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.delete'::text) AS has_capability)",
        ),
      }),
      pgPolicy("Admin content read", {
        as: "permissive",
        for: "select",
        to: ["authenticated"],
        using: sql.raw(
          "( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.read'::text) AS has_capability)",
        ),
      }),
      pgPolicy("Admin content update", {
        as: "permissive",
        for: "update",
        to: ["authenticated"],
        using: sql.raw(
          "( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text) AS has_capability)",
        ),
        withCheck: sql.raw(
          "( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text) AS has_capability)",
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
        exactTextObjectArray("personal", ["label", "value"]),
      ),
      check(
        "about_principles_shape_check",
        exactTextObjectArray("principles", ["title", "copy"]),
      ),
      check(
        "about_required_copy_nonblank_check",
        sql.raw(
          "((btrim(summary) <> ''::text) AND (btrim(headline) <> ''::text) AND (btrim(objective) <> ''::text))",
        ),
      ),
      check("about_story_items_check", nonblankTextArray("story")),
      uniqueIndex("portfolio_about_singleton_key").using(
        "btree",
        sql.raw("(true)"),
      ),
    ],
  )
  .enableRLS();
