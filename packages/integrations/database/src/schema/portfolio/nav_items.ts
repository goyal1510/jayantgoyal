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
import { portfolioSectionContent } from "../portfolio/section_content";

export const portfolioNavItems = portfolio
  .table(
    "nav_items",
    {
      id: uuid("id").notNull().default(uuidV7Default),
      section_id: text("section_id").notNull(),
      label: text("label").notNull(),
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
      note: text("note"),
    },
    (t): PgTableExtraConfigValue[] => [
      pgPolicy("nav_items_backend_select", {
        as: "permissive",
        for: "select",
        to: ["jg_admin"],
        using: sql.raw(
          "(select exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text))",
        ),
      }),
      pgPolicy("nav_items_backend_insert", {
        as: "permissive",
        for: "insert",
        to: ["jg_admin"],
        withCheck: sql.raw(
          "(select exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text))",
        ),
      }),
      pgPolicy("nav_items_backend_update", {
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
        to: ["public"],
        using: sql.raw(
          "(is_visible AND (EXISTS ( SELECT 1\n   FROM portfolio.section_content\n  WHERE ((section_content.section_key = nav_items.section_id) AND section_content.is_visible))))",
        ),
      }),
      primaryKey({ name: "nav_items_pkey", columns: [t["id"]] }),
      check(
        "nav_items_sort_order_nonnegative_check",
        sql.raw("(sort_order >= 0)"),
      ),
      check(
        "nav_items_required_fields_nonblank_check",
        sql.raw(
          "((btrim(section_id) <> ''::text) AND (btrim(label) <> ''::text))",
        ),
      ),
      check(
        "nav_items_section_id_check",
        sql.raw(
          "(section_id = ANY (ARRAY['hero'::text, 'home'::text, 'about'::text, 'skills'::text, 'education'::text, 'experience'::text, 'credentials'::text, 'github_activity'::text, 'analytics'::text, 'work'::text, 'contact'::text, 'blog'::text, 'article'::text, 'resume'::text, 'studio'::text, 'case-studies'::text, 'engineering'::text]))",
        ),
      ),
      foreignKey({
        name: "nav_items_section_id_fkey",
        columns: [t["section_id"]],
        foreignColumns: [portfolioSectionContent["section_key"]],
      })
        .onDelete("restrict")
        .onUpdate("cascade"),
      index("idx_nav_items_sort_order").using(
        "btree",
        t["sort_order"].asc().nullsLast(),
      ),
      uniqueIndex("portfolio_nav_items_section_id_key").using(
        "btree",
        t["section_id"].asc().nullsLast(),
      ),
    ],
  )
  .enableRLS();
