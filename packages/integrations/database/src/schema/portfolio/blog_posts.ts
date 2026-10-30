import { uuidV7Default, nonblankTextArray } from "../expressions";
// Maintained table DDL. SQL migrations own grants, triggers, helpers and auth references.
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  primaryKey,
  pgPolicy,
  text,
  timestamp,
  type PgTableExtraConfigValue,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { portfolio } from "../schemas";

export const portfolioBlogPosts = portfolio
  .table(
    "blog_posts",
    {
      id: uuid("id").notNull().default(uuidV7Default),
      title: text("title").notNull(),
      slug: text("slug").notNull(),
      excerpt: text("excerpt"),
      content: text("content").notNull().default(sql.raw("''::text")),
      cover_image: text("cover_image"),
      tags: text("tags").array().notNull().default(sql.raw("'{}'::text[]")),
      is_visible: boolean("is_visible").notNull().default(sql.raw("true")),
      is_published: boolean("is_published").notNull().default(sql.raw("false")),
      published_at: timestamp("published_at", {
        withTimezone: true,
        mode: "string",
      }),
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
      pgPolicy("Admin blog create", {
        as: "permissive",
        for: "insert",
        to: ["authenticated"],
        withCheck: sql.raw(
          "( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.create'::text) AS has_capability)",
        ),
      }),
      pgPolicy("Admin blog delete", {
        as: "permissive",
        for: "delete",
        to: ["authenticated"],
        using: sql.raw(
          "( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.delete'::text) AS has_capability)",
        ),
      }),
      pgPolicy("Admin blog read", {
        as: "permissive",
        for: "select",
        to: ["authenticated"],
        using: sql.raw(
          "( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.read'::text) AS has_capability)",
        ),
      }),
      pgPolicy("Admin blog update", {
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
      pgPolicy("Anyone can read published blog", {
        as: "permissive",
        for: "select",
        to: ["public"],
        using: sql.raw("((is_published = true) AND (is_visible = true))"),
      }),
      primaryKey({ name: "blog_posts_pkey", columns: [t["id"]] }),
      unique("blog_posts_slug_key").on(t.slug),
      check(
        "blog_posts_published_at_check",
        sql.raw("((NOT is_published) OR (published_at IS NOT NULL))"),
      ),
      check(
        "blog_posts_published_content_check",
        sql.raw("((NOT is_published) OR (btrim(content) <> ''::text))"),
      ),
      check(
        "blog_posts_required_fields_nonblank_check",
        sql.raw("((btrim(title) <> ''::text) AND (btrim(slug) <> ''::text))"),
      ),
      check(
        "blog_posts_slug_format_check",
        sql.raw("(slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'::text)"),
      ),
      check("blog_posts_tags_items_check", nonblankTextArray("tags")),
      index("idx_blog_published").using(
        "btree",
        t["is_published"].asc().nullsLast(),
        t["is_visible"].asc().nullsLast(),
        t["published_at"].desc().nullsFirst(),
      ),
    ],
  )
  .enableRLS();
