import { uuidV7Default } from "../expressions";
// Maintained table DDL. SQL migrations own grants, triggers, helpers and auth references.
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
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

export const portfolioEducation = portfolio
  .table(
    "education",
    {
      id: uuid("id").notNull().default(uuidV7Default),
      school: text("school").notNull(),
      degree: text("degree").notNull(),
      period: text("period").notNull(),
      location: text("location"),
      detail: text("detail"),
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
        using: sql.raw("(is_visible = true)"),
      }),
      primaryKey({ name: "education_pkey", columns: [t["id"]] }),
      check(
        "education_required_fields_nonblank_check",
        sql.raw(
          "((btrim(school) <> ''::text) AND (btrim(degree) <> ''::text) AND (btrim(period) <> ''::text))",
        ),
      ),
      check(
        "education_sort_order_nonnegative_check",
        sql.raw("(sort_order >= 0)"),
      ),
      index("idx_education_sort_order").using(
        "btree",
        t["sort_order"].asc().nullsLast(),
      ),
    ],
  )
  .enableRLS();
