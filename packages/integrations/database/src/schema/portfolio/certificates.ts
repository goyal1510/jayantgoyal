import { uuidV7Default } from "../expressions";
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

export const portfolioCertificates = portfolio
  .table(
    "certificates",
    {
      id: uuid("id").notNull().default(uuidV7Default),
      name: text("name").notNull(),
      description: text("description"),
      category: text("category").notNull(),
      issuer: text("issuer").notNull(),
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
      issued_at: date("issued_at", { mode: "string" }),
      credential_id: text("credential_id"),
      credential_url: text("credential_url"),
      image_alt: text("image_alt").notNull(),
      document_url: text("document_url").notNull(),
      preview_url: text("preview_url").notNull(),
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
      primaryKey({ name: "certificates_pkey", columns: [t["id"]] }),
      check(
        "certificates_required_fields_nonblank_check",
        sql.raw(
          "((btrim(name) <> ''::text) AND (btrim(category) <> ''::text) AND (btrim(issuer) <> ''::text) AND (btrim(image_alt) <> ''::text) AND (btrim(document_url) <> ''::text) AND (btrim(preview_url) <> ''::text))",
        ),
      ),
      check(
        "certificates_sort_order_nonnegative_check",
        sql.raw("(sort_order >= 0)"),
      ),
      index("idx_certificates_sort_order").using(
        "btree",
        t["sort_order"].asc().nullsLast(),
      ),
    ],
  )
  .enableRLS();
