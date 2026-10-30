import { uuidV7Default, nonblankTextArray } from "../expressions";
// Maintained table DDL. SQL migrations own grants, triggers, helpers and auth references.
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  primaryKey,
  pgPolicy,
  text,
  timestamp,
  type PgTableExtraConfigValue,
  uuid,
} from "drizzle-orm/pg-core";
import { portfolio } from "../schemas";

export const portfolioExperience = portfolio
  .table(
    "experience",
    {
      id: uuid("id").notNull().default(uuidV7Default),
      company: text("company").notNull(),
      role: text("role").notNull(),
      period: text("period").notNull().default(sql.raw("''::text")),
      location: text("location"),
      summary: text("summary"),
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
      bullets: text("bullets")
        .array()
        .notNull()
        .default(sql.raw("'{}'::text[]")),
      company_url: text("company_url"),
      company_linkedin_url: text("company_linkedin_url"),
      start_date: date("start_date", { mode: "string" }),
      end_date: date("end_date", { mode: "string" }),
      count_in_experience: boolean("count_in_experience")
        .notNull()
        .default(sql.raw("false")),
    },
    (t): PgTableExtraConfigValue[] => [
      pgPolicy("experience_aggregate_backend_select", {
        as: "permissive",
        for: "select",
        to: ["jg_portfolio"],
        using: sql.raw("true"),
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
        to: ["public"],
        using: sql.raw("(is_visible = true)"),
      }),
      primaryKey({ name: "experience_pkey", columns: [t["id"]] }),
      check("experience_bullets_items_check", nonblankTextArray("bullets")),
      check(
        "experience_company_linkedin_url_check",
        sql.raw(
          "((company_linkedin_url IS NULL) OR ((company_linkedin_url = btrim(company_linkedin_url)) AND (company_linkedin_url ~* '^https://([[:alnum:]-]+\\.)?linkedin\\.com/(company|in)/[^[:space:]]+/?$'::text)))",
        ),
      ),
      check(
        "experience_company_url_public_check",
        sql.raw(
          "((company_url IS NULL) OR ((company_url = btrim(company_url)) AND (company_url ~* '^https?://[^[:space:]]+$'::text)))",
        ),
      ),
      check(
        "experience_count_requires_start_check",
        sql.raw("((NOT count_in_experience) OR (start_date IS NOT NULL))"),
      ),
      check(
        "experience_dates_check",
        sql.raw(
          "(((start_date IS NULL) OR isfinite(start_date)) AND ((end_date IS NULL) OR ((start_date IS NOT NULL) AND isfinite(end_date) AND (end_date >= start_date))))",
        ),
      ),
      check(
        "experience_required_fields_nonblank_check",
        sql.raw(
          "((btrim(company) <> ''::text) AND (btrim(role) <> ''::text) AND ((start_date IS NOT NULL) OR (btrim(period) <> ''::text)))",
        ),
      ),
      check(
        "experience_sort_order_nonnegative_check",
        sql.raw("(sort_order >= 0)"),
      ),
      index("idx_experience_sort_order").using(
        "btree",
        t["sort_order"].asc().nullsLast(),
      ),
    ],
  )
  .enableRLS();
