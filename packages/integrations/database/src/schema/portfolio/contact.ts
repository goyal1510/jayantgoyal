import { uuidV7Default, exactTextObjectArray } from "../expressions";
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
      id: uuid("id").notNull().default(uuidV7Default),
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
        exactTextObjectArray("socials", ["label", "href", "icon_key"]),
      ),
      uniqueIndex("portfolio_contact_singleton_key").using(
        "btree",
        sql.raw("(true)"),
      ),
    ],
  )
  .enableRLS();
