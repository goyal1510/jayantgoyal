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

export const portfolioContact = portfolio
  .table(
    "contact",
    {
      id: uuid("id").notNull().default(sql.raw("foundation.uuid_v7()")),
      email: text("email").notNull(),
      phone: text("phone").notNull(),
      location: text("location").notNull(),
      socials: jsonb("socials").notNull().default(sql.raw("'[]'::jsonb")),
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
      primaryKey({ name: "contact_pkey", columns: [t["id"]] }),
      check(
        "contact_required_fields_nonblank_check",
        sql.raw(
          "((btrim(email) <> ''::text) AND (btrim(phone) <> ''::text) AND (btrim(location) <> ''::text))",
        ),
      ),
      check(
        "contact_socials_shape_check",
        sql.raw(
          "portfolio.is_exact_text_object_array(socials, ARRAY['label'::text, 'href'::text, 'icon_key'::text])",
        ),
      ),
      uniqueIndex("portfolio_contact_singleton_key").using(
        "btree",
        sql.raw("(true)"),
      ),
    ],
  )
  .enableRLS();
