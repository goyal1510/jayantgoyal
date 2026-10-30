import { uuidV7Default } from "../expressions";
// Maintained table DDL. SQL migrations own grants, triggers, helpers and auth references.
import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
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

export const portfolioLinkedinPosts = portfolio
  .table(
    "linkedin_posts",
    {
      id: uuid("id").notNull().default(uuidV7Default),
      status: text("status").notNull().default(sql.raw("'planned'::text")),
      topic: text("topic"),
      content: text("content").notNull(),
      article_url: text("article_url"),
      blog_slug: text("blog_slug"),
      linkedin_post_urn: text("linkedin_post_urn"),
      linkedin_post_url: text("linkedin_post_url"),
      scheduled_for: timestamp("scheduled_for", {
        withTimezone: true,
        mode: "string",
      }),
      published_at: timestamp("published_at", {
        withTimezone: true,
        mode: "string",
      }),
      deleted_at: timestamp("deleted_at", {
        withTimezone: true,
        mode: "string",
      }),
      replaces_id: uuid("replaces_id"),
      publication_error: text("publication_error"),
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
      pgPolicy("Admin LinkedIn create", {
        as: "permissive",
        for: "insert",
        to: ["authenticated"],
        withCheck: sql.raw(
          "( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.create'::text) AS has_capability)",
        ),
      }),
      pgPolicy("Admin LinkedIn read", {
        as: "permissive",
        for: "select",
        to: ["authenticated"],
        using: sql.raw(
          "( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.read'::text) AS has_capability)",
        ),
      }),
      pgPolicy("Admin LinkedIn update", {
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
      primaryKey({ name: "linkedin_posts_pkey", columns: [t["id"]] }),
      unique("linkedin_posts_linkedin_post_urn_key").on(t.linkedin_post_urn),
      unique("linkedin_posts_replaces_id_key").on(t.replaces_id),
      check(
        "linkedin_posts_article_url_check",
        sql.raw("((article_url IS NULL) OR (article_url ~ '^https://'::text))"),
      ),
      check(
        "linkedin_posts_blog_slug_check",
        sql.raw(
          "((blog_slug IS NULL) OR (blog_slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'::text))",
        ),
      ),
      check(
        "linkedin_posts_content_check",
        sql.raw(
          "((char_length(btrim(content)) >= 1) AND (char_length(btrim(content)) <= 3000))",
        ),
      ),
      check(
        "linkedin_posts_error_check",
        sql.raw(
          "((publication_error IS NULL) OR (char_length(publication_error) <= 2000))",
        ),
      ),
      check(
        "linkedin_posts_publication_check",
        sql.raw(
          "((status <> ALL (ARRAY['published'::text, 'replaced'::text, 'deleted'::text])) OR ((linkedin_post_urn IS NOT NULL) AND (linkedin_post_url IS NOT NULL) AND (published_at IS NOT NULL)))",
        ),
      ),
      check(
        "linkedin_posts_removal_check",
        sql.raw(
          "((status = ANY (ARRAY['replaced'::text, 'deleted'::text])) = (deleted_at IS NOT NULL))",
        ),
      ),
      check(
        "linkedin_posts_replacement_check",
        sql.raw("(replaces_id IS DISTINCT FROM id)"),
      ),
      check(
        "linkedin_posts_schedule_check",
        sql.raw(
          "((status <> 'scheduled'::text) OR (scheduled_for IS NOT NULL))",
        ),
      ),
      check(
        "linkedin_posts_status_check",
        sql.raw(
          "(status = ANY (ARRAY['planned'::text, 'scheduled'::text, 'publishing'::text, 'published'::text, 'replaced'::text, 'deleted'::text, 'failed'::text]))",
        ),
      ),
      check(
        "linkedin_posts_topic_check",
        sql.raw(
          "((topic IS NULL) OR ((char_length(btrim(topic)) >= 1) AND (char_length(btrim(topic)) <= 160)))",
        ),
      ),
      check(
        "linkedin_posts_url_check",
        sql.raw(
          "((linkedin_post_url IS NULL) OR (linkedin_post_url ~ '^https://www[.]linkedin[.]com/feed/update/urn:li:(share|ugcPost):[0-9]+/?$'::text))",
        ),
      ),
      check(
        "linkedin_posts_urn_check",
        sql.raw(
          "((linkedin_post_urn IS NULL) OR (linkedin_post_urn ~ '^urn:li:(share|ugcPost):[0-9]+$'::text))",
        ),
      ),
      foreignKey({
        name: "linkedin_posts_replaces_id_fkey",
        columns: [t["replaces_id"]],
        foreignColumns: [t["id"]],
      })
        .onDelete("set null")
        .onUpdate("no action"),
      index("linkedin_posts_published_at_idx")
        .using("btree", t["published_at"].desc().nullsFirst())
        .where(sql.raw("(published_at IS NOT NULL)")),
      index("linkedin_posts_queue_idx").using(
        "btree",
        t["status"].asc().nullsLast(),
        t["scheduled_for"].asc().nullsLast(),
        t["created_at"].asc().nullsLast(),
      ),
    ],
  )
  .enableRLS();
