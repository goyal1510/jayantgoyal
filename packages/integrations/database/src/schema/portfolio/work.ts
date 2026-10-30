import {
  uuidV7Default,
  nonblankTextArray,
  caseStudyShape,
  publishedCaseStudy,
} from "../expressions";
// Maintained table DDL. SQL migrations own grants, triggers, helpers and auth references.
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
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

export const portfolioWork = portfolio
  .table(
    "work",
    {
      id: uuid("id").notNull().default(uuidV7Default),
      name: text("name").notNull(),
      short_description: text("short_description").notNull(),
      github_link: text("github_link"),
      live_link: text("live_link"),
      sort_order: integer("sort_order").notNull().default(sql.raw("0")),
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
      slug: text("slug").notNull(),
      eyebrow: text("eyebrow").notNull(),
      impact: text("impact").notNull(),
      contribution: text("contribution").notNull(),
      year_label: text("year_label").notNull(),
      image_alt: text("image_alt").notNull(),
      image_url: text("image_url").notNull(),
      tags: text("tags").array().notNull().default(sql.raw("'{}'::text[]")),
      case_study: jsonb("case_study"),
      case_study_published: boolean("case_study_published")
        .notNull()
        .default(sql.raw("false")),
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
      pgPolicy("Public work access", {
        as: "permissive",
        for: "select",
        to: ["public"],
        using: sql.raw("(is_visible = true)"),
      }),
      primaryKey({ name: "work_pkey", columns: [t["id"]] }),
      check(
        "work_case_study_publication_check",
        publishedCaseStudy("case_study", "case_study_published"),
      ),
      check("work_case_study_shape_check", caseStudyShape("case_study")),
      check(
        "work_required_fields_nonblank_check",
        sql.raw(
          "((btrim(name) <> ''::text) AND (btrim(short_description) <> ''::text) AND (btrim(slug) <> ''::text) AND (btrim(eyebrow) <> ''::text) AND (btrim(impact) <> ''::text) AND (btrim(contribution) <> ''::text) AND (btrim(year_label) <> ''::text) AND (btrim(image_alt) <> ''::text) AND (btrim(image_url) <> ''::text))",
        ),
      ),
      check(
        "work_slug_format_check",
        sql.raw("(slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'::text)"),
      ),
      check("work_sort_order_nonnegative_check", sql.raw("(sort_order >= 0)")),
      check("work_tags_items_check", nonblankTextArray("tags")),
      index("idx_work_sort_order").using(
        "btree",
        t["sort_order"].asc().nullsLast(),
      ),
      uniqueIndex("portfolio_work_slug_key").using(
        "btree",
        t["slug"].asc().nullsLast(),
      ),
    ],
  )
  .enableRLS();
