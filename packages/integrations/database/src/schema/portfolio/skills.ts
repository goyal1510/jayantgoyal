import { uuidV7Default } from "../expressions";
// Maintained table DDL. SQL migrations own grants, triggers, helpers and auth references.
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  foreignKey,
  index,
  integer,
  primaryKey,
  pgPolicy,
  text,
  timestamp,
  type PgTableExtraConfigValue,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { portfolio } from "../schemas";
import { portfolioSkillCategories } from "../portfolio/skill_categories";

export const portfolioSkills = portfolio
  .table(
    "skills",
    {
      id: uuid("id").notNull().default(uuidV7Default),
      category_id: uuid("category_id").notNull(),
      name: text("name").notNull(),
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
      proficiency: text("proficiency").notNull(),
      evidence: text("evidence").notNull(),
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
        using: sql.raw(
          "(is_visible AND (EXISTS ( SELECT 1\n   FROM portfolio.skill_categories\n  WHERE ((skill_categories.id = skills.category_id) AND skill_categories.is_visible))))",
        ),
      }),
      primaryKey({ name: "skills_pkey", columns: [t["id"]] }),
      check(
        "skills_proficiency_check",
        sql.raw(
          "(proficiency = ANY (ARRAY['core'::text, 'strong'::text, 'working'::text, 'exploring'::text]))",
        ),
      ),
      check(
        "skills_required_fields_nonblank_check",
        sql.raw(
          "((btrim(name) <> ''::text) AND (btrim(evidence) <> ''::text))",
        ),
      ),
      check(
        "skills_sort_order_nonnegative_check",
        sql.raw("(sort_order >= 0)"),
      ),
      foreignKey({
        name: "skills_category_id_fkey",
        columns: [t["category_id"]],
        foreignColumns: [portfolioSkillCategories["id"]],
      })
        .onDelete("cascade")
        .onUpdate("no action"),
      index("idx_skills_sort_order").using(
        "btree",
        t["sort_order"].asc().nullsLast(),
      ),
      uniqueIndex("portfolio_skills_category_name_key").using(
        "btree",
        sql.raw("category_id"),
        sql.raw("lower(TRIM(BOTH FROM name))"),
      ),
    ],
  )
  .enableRLS();
