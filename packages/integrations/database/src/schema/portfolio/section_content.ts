import { uuidV7Default } from "../expressions";
// Maintained table DDL. SQL migrations own grants, triggers, helpers and auth references.
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  jsonb,
  primaryKey,
  pgPolicy,
  text,
  timestamp,
  type PgTableExtraConfigValue,
  uuid,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { portfolio } from "../schemas";

export const portfolioSectionContent = portfolio
  .table(
    "section_content",
    {
      id: uuid("id").notNull().default(uuidV7Default),
      section_key: text("section_key").notNull(),
      eyebrow: text("eyebrow").notNull(),
      headline: text("headline"),
      accent: text("accent"),
      description: text("description"),
      supporting_text: text("supporting_text"),
      is_visible: boolean("is_visible").notNull().default(sql.raw("true")),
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
      labels: jsonb("labels").notNull().default(sql.raw("'{}'::jsonb")),
    },
    (t): PgTableExtraConfigValue[] => [
      pgPolicy("section_content_backend_select", {
        as: "permissive",
        for: "select",
        to: ["jg_admin"],
        using: sql.raw(
          "(select exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text))",
        ),
      }),
      pgPolicy("section_content_backend_insert", {
        as: "permissive",
        for: "insert",
        to: ["jg_admin"],
        withCheck: sql.raw(
          "(select exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text))",
        ),
      }),
      pgPolicy("section_content_backend_update", {
        as: "permissive",
        for: "update",
        to: ["jg_admin"],
        using: sql.raw(
          "(select exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text))",
        ),
        withCheck: sql.raw(
          "(select exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text))",
        ),
      }),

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
        to: ["anon", "authenticated"],
        using: sql.raw("true"),
      }),
      uniqueIndex("portfolio_section_content_key_key").on(t.section_key),
      primaryKey({ name: "section_content_pkey", columns: [t["id"]] }),
      check(
        "section_content_labels_object_check",
        sql.raw("(jsonb_typeof(labels) = 'object'::text)"),
      ),
      check(
        "section_content_required_fields_nonblank_check",
        sql.raw(
          "((btrim(section_key) <> ''::text) AND (btrim(eyebrow) <> ''::text))",
        ),
      ),
      check(
        "section_content_section_key_check",
        sql.raw(
          "(section_key = ANY (ARRAY['hero'::text, 'home'::text, 'about'::text, 'skills'::text, 'education'::text, 'experience'::text, 'credentials'::text, 'github_activity'::text, 'analytics'::text, 'work'::text, 'contact'::text, 'blog'::text, 'article'::text, 'resume'::text, 'studio'::text, 'case-studies'::text, 'engineering'::text]))",
        ),
      ),
    ],
  )
  .enableRLS();
