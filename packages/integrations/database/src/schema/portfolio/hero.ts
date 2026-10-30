import { uuidV7Default } from "../expressions";
// Maintained table DDL. SQL migrations own grants, triggers, helpers and auth references.
import { sql } from "drizzle-orm";
import {
  check,
  primaryKey,
  pgPolicy,
  text,
  timestamp,
  type PgTableExtraConfigValue,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { portfolio } from "../schemas";

export const portfolioHero = portfolio
  .table(
    "hero",
    {
      id: uuid("id").notNull().default(uuidV7Default),
      role: text("role").notNull(),
      tagline: text("tagline").notNull(),
      blurb: text("blurb").notNull(),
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
      current_title: text("current_title").notNull(),
      availability: text("availability").notNull(),
      resume_url: text("resume_url").notNull(),
      github_username: text("github_username").notNull(),
      seo_description: text("seo_description").notNull(),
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
      primaryKey({ name: "hero_pkey", columns: [t["id"]] }),
      check(
        "hero_required_fields_nonblank_check",
        sql.raw(
          "((btrim(role) <> ''::text) AND (btrim(tagline) <> ''::text) AND (btrim(blurb) <> ''::text) AND (btrim(headline) <> ''::text) AND (btrim(current_title) <> ''::text) AND (btrim(availability) <> ''::text) AND (btrim(resume_url) <> ''::text) AND (btrim(github_username) <> ''::text) AND (btrim(seo_description) <> ''::text))",
        ),
      ),
      uniqueIndex("portfolio_hero_singleton_key").using(
        "btree",
        sql.raw("(true)"),
      ),
    ],
  )
  .enableRLS();
