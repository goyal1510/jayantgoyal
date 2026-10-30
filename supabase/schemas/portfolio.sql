


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


CREATE SCHEMA IF NOT EXISTS "portfolio";


ALTER SCHEMA "portfolio" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "portfolio"."is_complete_work_case_study"("value" "jsonb") RETURNS boolean
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO ''
    AS $$
  select case
    when not portfolio.is_work_case_study_shape(value) then false
    else
      pg_catalog.btrim(value ->> 'problem') <> ''
      and pg_catalog.btrim(value ->> 'solution') <> ''
      and pg_catalog.btrim(value ->> 'architecture') <> ''
      and pg_catalog.btrim(value ->> 'security') <> ''
      and pg_catalog.btrim(value ->> 'tradeoffs') <> ''
      and pg_catalog.btrim(value ->> 'outcome') <> ''
      and pg_catalog.btrim(value ->> 'next_improvement') <> ''
      and pg_catalog.jsonb_array_length(value -> 'decisions') >= 2
      and not exists (
        select 1
        from pg_catalog.jsonb_array_elements(value -> 'decisions') as decision
        where pg_catalog.btrim(decision ->> 'title') = ''
          or pg_catalog.btrim(decision ->> 'detail') = ''
      )
  end;
$$;


ALTER FUNCTION "portfolio"."is_complete_work_case_study"("value" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "portfolio"."is_exact_text_object_array"("value" "jsonb", "required_fields" "text"[]) RETURNS boolean
    LANGUAGE "plpgsql" IMMUTABLE STRICT
    SET "search_path" TO ''
    AS $$
declare
  element jsonb;
  required_field text;
  object_key text;
begin
  if jsonb_typeof(value) is distinct from 'array' then
    return false;
  end if;

  for element in
    select item
    from jsonb_array_elements(value) as elements(item)
  loop
    if jsonb_typeof(element) is distinct from 'object' then
      return false;
    end if;

    foreach required_field in array required_fields loop
      if jsonb_typeof(element -> required_field) is distinct from 'string'
        or btrim(element ->> required_field) = '' then
        return false;
      end if;
    end loop;

    for object_key in
      select key
      from jsonb_object_keys(element) as object_keys(key)
    loop
      if not object_key = any(required_fields) then
        return false;
      end if;
    end loop;
  end loop;

  return true;
end;
$$;


ALTER FUNCTION "portfolio"."is_exact_text_object_array"("value" "jsonb", "required_fields" "text"[]) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "portfolio"."is_work_case_study_shape"("value" "jsonb") RETURNS boolean
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO ''
    AS $$
  select
    value is not null
    and pg_catalog.jsonb_typeof(value) = 'object'
    and pg_catalog.jsonb_typeof(value -> 'problem') = 'string'
    and pg_catalog.jsonb_typeof(value -> 'solution') = 'string'
    and pg_catalog.jsonb_typeof(value -> 'architecture') = 'string'
    and pg_catalog.jsonb_typeof(value -> 'security') = 'string'
    and pg_catalog.jsonb_typeof(value -> 'tradeoffs') = 'string'
    and pg_catalog.jsonb_typeof(value -> 'outcome') = 'string'
    and pg_catalog.jsonb_typeof(value -> 'next_improvement') = 'string'
    and pg_catalog.jsonb_typeof(value -> 'decisions') = 'array'
    and not exists (
      select 1
      from pg_catalog.jsonb_array_elements(value -> 'decisions') as decision
      where pg_catalog.jsonb_typeof(decision) <> 'object'
        or pg_catalog.jsonb_typeof(decision -> 'title') <> 'string'
        or pg_catalog.jsonb_typeof(decision -> 'detail') <> 'string'
    );
$$;


ALTER FUNCTION "portfolio"."is_work_case_study_shape"("value" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "portfolio"."update_updated_at_column"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;


ALTER FUNCTION "portfolio"."update_updated_at_column"() OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "portfolio"."about" (
    "id" "uuid" DEFAULT (((("lpad"("to_hex"(((EXTRACT(epoch FROM "clock_timestamp"()) * (1000)::numeric))::bigint), 12, '0'::"text") || '7'::"text") || "substr"("replace"(("gen_random_uuid"())::"text", '-'::"text", ''::"text"), 14, 3)) || "substr"("replace"(("gen_random_uuid"())::"text", '-'::"text", ''::"text"), 17, 16)))::"uuid" NOT NULL,
    "summary" "text" NOT NULL,
    "personal" "jsonb" DEFAULT '[]'::"jsonb" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "headline" "text" NOT NULL,
    "objective" "text" NOT NULL,
    "principles" "jsonb" DEFAULT '[]'::"jsonb" NOT NULL,
    "story" "text"[] DEFAULT '{}'::"text"[] NOT NULL,
    CONSTRAINT "about_personal_shape_check" CHECK (
CASE
    WHEN ("personal" IS NULL) THEN NULL::boolean
    WHEN ("jsonb_typeof"("personal") <> 'array'::"text") THEN false
    ELSE ((NOT "jsonb_path_exists"("personal", 'strict $[*]?(@.type() != "object")'::"jsonpath")) AND (NOT "jsonb_path_exists"("personal", '$[*]?(((((!(exists (@."label")) || @."label".type() != "string") || @."label" like_regex "^ *$") || !(exists (@."value"))) || @."value".type() != "string") || @."value" like_regex "^ *$")'::"jsonpath")) AND (NOT "jsonb_path_exists"("personal", '$[*].keyvalue()?(@."key" != "label" && @."key" != "value")'::"jsonpath", '{}'::"jsonb", true)))
END),
    CONSTRAINT "about_principles_shape_check" CHECK (
CASE
    WHEN ("principles" IS NULL) THEN NULL::boolean
    WHEN ("jsonb_typeof"("principles") <> 'array'::"text") THEN false
    ELSE ((NOT "jsonb_path_exists"("principles", 'strict $[*]?(@.type() != "object")'::"jsonpath")) AND (NOT "jsonb_path_exists"("principles", '$[*]?(((((!(exists (@."title")) || @."title".type() != "string") || @."title" like_regex "^ *$") || !(exists (@."copy"))) || @."copy".type() != "string") || @."copy" like_regex "^ *$")'::"jsonpath")) AND (NOT "jsonb_path_exists"("principles", '$[*].keyvalue()?(@."key" != "title" && @."key" != "copy")'::"jsonpath", '{}'::"jsonb", true)))
END),
    CONSTRAINT "about_required_copy_nonblank_check" CHECK ((("btrim"("summary") <> ''::"text") AND ("btrim"("headline") <> ''::"text") AND ("btrim"("objective") <> ''::"text"))),
    CONSTRAINT "about_story_items_check" CHECK ((NOT "jsonb_path_exists"("to_jsonb"("story"), '$[*]?(@ == null || @ like_regex "^ *$")'::"jsonpath")))
);


ALTER TABLE "portfolio"."about" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "portfolio"."blog_posts" (
    "id" "uuid" DEFAULT (((("lpad"("to_hex"(((EXTRACT(epoch FROM "clock_timestamp"()) * (1000)::numeric))::bigint), 12, '0'::"text") || '7'::"text") || "substr"("replace"(("gen_random_uuid"())::"text", '-'::"text", ''::"text"), 14, 3)) || "substr"("replace"(("gen_random_uuid"())::"text", '-'::"text", ''::"text"), 17, 16)))::"uuid" NOT NULL,
    "title" "text" NOT NULL,
    "slug" "text" NOT NULL,
    "excerpt" "text",
    "content" "text" DEFAULT ''::"text" NOT NULL,
    "cover_image" "text",
    "tags" "text"[] DEFAULT '{}'::"text"[] NOT NULL,
    "is_visible" boolean DEFAULT true NOT NULL,
    "is_published" boolean DEFAULT false NOT NULL,
    "published_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "blog_posts_published_at_check" CHECK (((NOT "is_published") OR ("published_at" IS NOT NULL))),
    CONSTRAINT "blog_posts_published_content_check" CHECK (((NOT "is_published") OR ("btrim"("content") <> ''::"text"))),
    CONSTRAINT "blog_posts_required_fields_nonblank_check" CHECK ((("btrim"("title") <> ''::"text") AND ("btrim"("slug") <> ''::"text"))),
    CONSTRAINT "blog_posts_slug_format_check" CHECK (("slug" ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'::"text")),
    CONSTRAINT "blog_posts_tags_items_check" CHECK ((NOT "jsonb_path_exists"("to_jsonb"("tags"), '$[*]?(@ == null || @ like_regex "^ *$")'::"jsonpath")))
);


ALTER TABLE "portfolio"."blog_posts" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "portfolio"."certificates" (
    "id" "uuid" DEFAULT (((("lpad"("to_hex"(((EXTRACT(epoch FROM "clock_timestamp"()) * (1000)::numeric))::bigint), 12, '0'::"text") || '7'::"text") || "substr"("replace"(("gen_random_uuid"())::"text", '-'::"text", ''::"text"), 14, 3)) || "substr"("replace"(("gen_random_uuid"())::"text", '-'::"text", ''::"text"), 17, 16)))::"uuid" NOT NULL,
    "name" "text" NOT NULL,
    "description" "text",
    "category" "text" NOT NULL,
    "issuer" "text" NOT NULL,
    "sort_order" integer DEFAULT 0 NOT NULL,
    "is_visible" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "issued_at" "date",
    "credential_id" "text",
    "credential_url" "text",
    "image_alt" "text" NOT NULL,
    "document_url" "text" NOT NULL,
    "preview_url" "text" NOT NULL,
    CONSTRAINT "certificates_required_fields_nonblank_check" CHECK ((("btrim"("name") <> ''::"text") AND ("btrim"("category") <> ''::"text") AND ("btrim"("issuer") <> ''::"text") AND ("btrim"("image_alt") <> ''::"text") AND ("btrim"("document_url") <> ''::"text") AND ("btrim"("preview_url") <> ''::"text"))),
    CONSTRAINT "certificates_sort_order_nonnegative_check" CHECK (("sort_order" >= 0))
);


ALTER TABLE "portfolio"."certificates" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "portfolio"."contact" (
    "id" "uuid" DEFAULT (((("lpad"("to_hex"(((EXTRACT(epoch FROM "clock_timestamp"()) * (1000)::numeric))::bigint), 12, '0'::"text") || '7'::"text") || "substr"("replace"(("gen_random_uuid"())::"text", '-'::"text", ''::"text"), 14, 3)) || "substr"("replace"(("gen_random_uuid"())::"text", '-'::"text", ''::"text"), 17, 16)))::"uuid" NOT NULL,
    "email" "text" NOT NULL,
    "phone" "text" NOT NULL,
    "location" "text" NOT NULL,
    "socials" "jsonb" DEFAULT '[]'::"jsonb" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "contact_required_fields_nonblank_check" CHECK ((("btrim"("email") <> ''::"text") AND ("btrim"("phone") <> ''::"text") AND ("btrim"("location") <> ''::"text"))),
    CONSTRAINT "contact_socials_shape_check" CHECK (
CASE
    WHEN ("socials" IS NULL) THEN NULL::boolean
    WHEN ("jsonb_typeof"("socials") <> 'array'::"text") THEN false
    ELSE ((NOT "jsonb_path_exists"("socials", 'strict $[*]?(@.type() != "object")'::"jsonpath")) AND (NOT "jsonb_path_exists"("socials", '$[*]?((((((((!(exists (@."label")) || @."label".type() != "string") || @."label" like_regex "^ *$") || !(exists (@."href"))) || @."href".type() != "string") || @."href" like_regex "^ *$") || !(exists (@."icon_key"))) || @."icon_key".type() != "string") || @."icon_key" like_regex "^ *$")'::"jsonpath")) AND (NOT "jsonb_path_exists"("socials", '$[*].keyvalue()?((@."key" != "label" && @."key" != "href") && @."key" != "icon_key")'::"jsonpath", '{}'::"jsonb", true)))
END)
);


ALTER TABLE "portfolio"."contact" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "portfolio"."contact_rate_limits" (
    "key_hash" "text" NOT NULL,
    "attempts" integer DEFAULT 1 NOT NULL,
    "reset_at" timestamp with time zone NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "contact_rate_limits_attempts_check" CHECK ((("attempts" >= 1) AND ("attempts" <= 6))),
    CONSTRAINT "contact_rate_limits_key_hash_check" CHECK (("key_hash" ~ '^[a-f0-9]{64}$'::"text"))
);


ALTER TABLE "portfolio"."contact_rate_limits" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "portfolio"."education" (
    "id" "uuid" DEFAULT (((("lpad"("to_hex"(((EXTRACT(epoch FROM "clock_timestamp"()) * (1000)::numeric))::bigint), 12, '0'::"text") || '7'::"text") || "substr"("replace"(("gen_random_uuid"())::"text", '-'::"text", ''::"text"), 14, 3)) || "substr"("replace"(("gen_random_uuid"())::"text", '-'::"text", ''::"text"), 17, 16)))::"uuid" NOT NULL,
    "school" "text" NOT NULL,
    "degree" "text" NOT NULL,
    "period" "text" NOT NULL,
    "location" "text",
    "detail" "text",
    "sort_order" integer DEFAULT 0 NOT NULL,
    "is_visible" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "education_required_fields_nonblank_check" CHECK ((("btrim"("school") <> ''::"text") AND ("btrim"("degree") <> ''::"text") AND ("btrim"("period") <> ''::"text"))),
    CONSTRAINT "education_sort_order_nonnegative_check" CHECK (("sort_order" >= 0))
);


ALTER TABLE "portfolio"."education" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "portfolio"."experience" (
    "id" "uuid" DEFAULT (((("lpad"("to_hex"(((EXTRACT(epoch FROM "clock_timestamp"()) * (1000)::numeric))::bigint), 12, '0'::"text") || '7'::"text") || "substr"("replace"(("gen_random_uuid"())::"text", '-'::"text", ''::"text"), 14, 3)) || "substr"("replace"(("gen_random_uuid"())::"text", '-'::"text", ''::"text"), 17, 16)))::"uuid" NOT NULL,
    "company" "text" NOT NULL,
    "role" "text" NOT NULL,
    "period" "text" DEFAULT ''::"text" NOT NULL,
    "location" "text",
    "summary" "text",
    "sort_order" integer DEFAULT 0 NOT NULL,
    "is_visible" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "bullets" "text"[] DEFAULT '{}'::"text"[] NOT NULL,
    "company_url" "text",
    "company_linkedin_url" "text",
    "start_date" "date",
    "end_date" "date",
    "count_in_experience" boolean DEFAULT false NOT NULL,
    CONSTRAINT "experience_bullets_items_check" CHECK ((NOT "jsonb_path_exists"("to_jsonb"("bullets"), '$[*]?(@ == null || @ like_regex "^ *$")'::"jsonpath"))),
    CONSTRAINT "experience_company_linkedin_url_check" CHECK ((("company_linkedin_url" IS NULL) OR (("company_linkedin_url" = "btrim"("company_linkedin_url")) AND ("company_linkedin_url" ~* '^https://([[:alnum:]-]+\.)?linkedin\.com/(company|in)/[^[:space:]]+/?$'::"text")))),
    CONSTRAINT "experience_company_url_public_check" CHECK ((("company_url" IS NULL) OR (("company_url" = "btrim"("company_url")) AND ("company_url" ~* '^https?://[^[:space:]]+$'::"text")))),
    CONSTRAINT "experience_count_requires_start_check" CHECK (((NOT "count_in_experience") OR ("start_date" IS NOT NULL))),
    CONSTRAINT "experience_dates_check" CHECK (((("start_date" IS NULL) OR "isfinite"("start_date")) AND (("end_date" IS NULL) OR (("start_date" IS NOT NULL) AND "isfinite"("end_date") AND ("end_date" >= "start_date"))))),
    CONSTRAINT "experience_required_fields_nonblank_check" CHECK ((("btrim"("company") <> ''::"text") AND ("btrim"("role") <> ''::"text") AND (("start_date" IS NOT NULL) OR ("btrim"("period") <> ''::"text")))),
    CONSTRAINT "experience_sort_order_nonnegative_check" CHECK (("sort_order" >= 0))
);


ALTER TABLE "portfolio"."experience" OWNER TO "postgres";


COMMENT ON COLUMN "portfolio"."experience"."period" IS 'Legacy display label used only when exact dates have not been confirmed.';



COMMENT ON COLUMN "portfolio"."experience"."company_url" IS 'Public website for the employer or the customer-facing product associated with the role.';



COMMENT ON COLUMN "portfolio"."experience"."company_linkedin_url" IS 'LinkedIn company page or organization profile associated with the experience.';



COMMENT ON COLUMN "portfolio"."experience"."start_date" IS 'Exact first working date. Null only for historical entries with unconfirmed dates.';



COMMENT ON COLUMN "portfolio"."experience"."end_date" IS 'Inclusive last working date; null means ongoing when start_date is known.';



COMMENT ON COLUMN "portfolio"."experience"."count_in_experience" IS 'Whether this interval contributes to the public total; independent of timeline visibility.';



CREATE TABLE IF NOT EXISTS "portfolio"."hero" (
    "id" "uuid" DEFAULT (((("lpad"("to_hex"(((EXTRACT(epoch FROM "clock_timestamp"()) * (1000)::numeric))::bigint), 12, '0'::"text") || '7'::"text") || "substr"("replace"(("gen_random_uuid"())::"text", '-'::"text", ''::"text"), 14, 3)) || "substr"("replace"(("gen_random_uuid"())::"text", '-'::"text", ''::"text"), 17, 16)))::"uuid" NOT NULL,
    "role" "text" NOT NULL,
    "tagline" "text" NOT NULL,
    "blurb" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "headline" "text" NOT NULL,
    "current_title" "text" NOT NULL,
    "availability" "text" NOT NULL,
    "resume_url" "text" NOT NULL,
    "github_username" "text" NOT NULL,
    "seo_description" "text" NOT NULL,
    CONSTRAINT "hero_required_fields_nonblank_check" CHECK ((("btrim"("role") <> ''::"text") AND ("btrim"("tagline") <> ''::"text") AND ("btrim"("blurb") <> ''::"text") AND ("btrim"("headline") <> ''::"text") AND ("btrim"("current_title") <> ''::"text") AND ("btrim"("availability") <> ''::"text") AND ("btrim"("resume_url") <> ''::"text") AND ("btrim"("github_username") <> ''::"text") AND ("btrim"("seo_description") <> ''::"text")))
);


ALTER TABLE "portfolio"."hero" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "portfolio"."linkedin_posts" (
    "id" "uuid" DEFAULT (((("lpad"("to_hex"(((EXTRACT(epoch FROM "clock_timestamp"()) * (1000)::numeric))::bigint), 12, '0'::"text") || '7'::"text") || "substr"("replace"(("gen_random_uuid"())::"text", '-'::"text", ''::"text"), 14, 3)) || "substr"("replace"(("gen_random_uuid"())::"text", '-'::"text", ''::"text"), 17, 16)))::"uuid" NOT NULL,
    "status" "text" DEFAULT 'planned'::"text" NOT NULL,
    "topic" "text",
    "content" "text" NOT NULL,
    "article_url" "text",
    "blog_slug" "text",
    "linkedin_post_urn" "text",
    "linkedin_post_url" "text",
    "scheduled_for" timestamp with time zone,
    "published_at" timestamp with time zone,
    "deleted_at" timestamp with time zone,
    "replaces_id" "uuid",
    "publication_error" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "linkedin_posts_article_url_check" CHECK ((("article_url" IS NULL) OR ("article_url" ~ '^https://'::"text"))),
    CONSTRAINT "linkedin_posts_blog_slug_check" CHECK ((("blog_slug" IS NULL) OR ("blog_slug" ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'::"text"))),
    CONSTRAINT "linkedin_posts_content_check" CHECK ((("char_length"("btrim"("content")) >= 1) AND ("char_length"("btrim"("content")) <= 3000))),
    CONSTRAINT "linkedin_posts_error_check" CHECK ((("publication_error" IS NULL) OR ("char_length"("publication_error") <= 2000))),
    CONSTRAINT "linkedin_posts_publication_check" CHECK ((("status" <> ALL (ARRAY['published'::"text", 'replaced'::"text", 'deleted'::"text"])) OR (("linkedin_post_urn" IS NOT NULL) AND ("linkedin_post_url" IS NOT NULL) AND ("published_at" IS NOT NULL)))),
    CONSTRAINT "linkedin_posts_removal_check" CHECK ((("status" = ANY (ARRAY['replaced'::"text", 'deleted'::"text"])) = ("deleted_at" IS NOT NULL))),
    CONSTRAINT "linkedin_posts_replacement_check" CHECK (("replaces_id" IS DISTINCT FROM "id")),
    CONSTRAINT "linkedin_posts_schedule_check" CHECK ((("status" <> 'scheduled'::"text") OR ("scheduled_for" IS NOT NULL))),
    CONSTRAINT "linkedin_posts_status_check" CHECK (("status" = ANY (ARRAY['planned'::"text", 'scheduled'::"text", 'publishing'::"text", 'published'::"text", 'replaced'::"text", 'deleted'::"text", 'failed'::"text"]))),
    CONSTRAINT "linkedin_posts_topic_check" CHECK ((("topic" IS NULL) OR (("char_length"("btrim"("topic")) >= 1) AND ("char_length"("btrim"("topic")) <= 160)))),
    CONSTRAINT "linkedin_posts_url_check" CHECK ((("linkedin_post_url" IS NULL) OR ("linkedin_post_url" ~ '^https://www[.]linkedin[.]com/feed/update/urn:li:(share|ugcPost):[0-9]+/?$'::"text"))),
    CONSTRAINT "linkedin_posts_urn_check" CHECK ((("linkedin_post_urn" IS NULL) OR ("linkedin_post_urn" ~ '^urn:li:(share|ugcPost):[0-9]+$'::"text")))
);


ALTER TABLE "portfolio"."linkedin_posts" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "portfolio"."nav_items" (
    "id" "uuid" DEFAULT (((("lpad"("to_hex"(((EXTRACT(epoch FROM "clock_timestamp"()) * (1000)::numeric))::bigint), 12, '0'::"text") || '7'::"text") || "substr"("replace"(("gen_random_uuid"())::"text", '-'::"text", ''::"text"), 14, 3)) || "substr"("replace"(("gen_random_uuid"())::"text", '-'::"text", ''::"text"), 17, 16)))::"uuid" NOT NULL,
    "section_id" "text" NOT NULL,
    "label" "text" NOT NULL,
    "sort_order" integer DEFAULT 0 NOT NULL,
    "is_visible" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "note" "text",
    CONSTRAINT "nav_items_required_fields_nonblank_check" CHECK ((("btrim"("section_id") <> ''::"text") AND ("btrim"("label") <> ''::"text"))),
    CONSTRAINT "nav_items_section_id_check" CHECK (("section_id" = ANY (ARRAY['hero'::"text", 'home'::"text", 'about'::"text", 'skills'::"text", 'education'::"text", 'experience'::"text", 'credentials'::"text", 'github_activity'::"text", 'analytics'::"text", 'work'::"text", 'contact'::"text", 'blog'::"text", 'article'::"text", 'resume'::"text", 'studio'::"text", 'case-studies'::"text", 'engineering'::"text"]))),
    CONSTRAINT "nav_items_sort_order_nonnegative_check" CHECK (("sort_order" >= 0))
);


ALTER TABLE "portfolio"."nav_items" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "portfolio"."section_content" (
    "id" "uuid" DEFAULT (((("lpad"("to_hex"(((EXTRACT(epoch FROM "clock_timestamp"()) * (1000)::numeric))::bigint), 12, '0'::"text") || '7'::"text") || "substr"("replace"(("gen_random_uuid"())::"text", '-'::"text", ''::"text"), 14, 3)) || "substr"("replace"(("gen_random_uuid"())::"text", '-'::"text", ''::"text"), 17, 16)))::"uuid" NOT NULL,
    "section_key" "text" NOT NULL,
    "eyebrow" "text" NOT NULL,
    "headline" "text",
    "accent" "text",
    "description" "text",
    "supporting_text" "text",
    "is_visible" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "labels" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    CONSTRAINT "section_content_labels_object_check" CHECK (("jsonb_typeof"("labels") = 'object'::"text")),
    CONSTRAINT "section_content_required_fields_nonblank_check" CHECK ((("btrim"("section_key") <> ''::"text") AND ("btrim"("eyebrow") <> ''::"text"))),
    CONSTRAINT "section_content_section_key_check" CHECK (("section_key" = ANY (ARRAY['hero'::"text", 'home'::"text", 'about'::"text", 'skills'::"text", 'education'::"text", 'experience'::"text", 'credentials'::"text", 'github_activity'::"text", 'analytics'::"text", 'work'::"text", 'contact'::"text", 'blog'::"text", 'article'::"text", 'resume'::"text", 'studio'::"text", 'case-studies'::"text", 'engineering'::"text"])))
);


ALTER TABLE "portfolio"."section_content" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "portfolio"."skill_categories" (
    "id" "uuid" DEFAULT (((("lpad"("to_hex"(((EXTRACT(epoch FROM "clock_timestamp"()) * (1000)::numeric))::bigint), 12, '0'::"text") || '7'::"text") || "substr"("replace"(("gen_random_uuid"())::"text", '-'::"text", ''::"text"), 14, 3)) || "substr"("replace"(("gen_random_uuid"())::"text", '-'::"text", ''::"text"), 17, 16)))::"uuid" NOT NULL,
    "title" "text" NOT NULL,
    "sort_order" integer DEFAULT 0 NOT NULL,
    "is_visible" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "description" "text" NOT NULL,
    CONSTRAINT "skill_categories_required_fields_nonblank_check" CHECK ((("btrim"("title") <> ''::"text") AND ("btrim"("description") <> ''::"text"))),
    CONSTRAINT "skill_categories_sort_order_nonnegative_check" CHECK (("sort_order" >= 0))
);


ALTER TABLE "portfolio"."skill_categories" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "portfolio"."skills" (
    "id" "uuid" DEFAULT (((("lpad"("to_hex"(((EXTRACT(epoch FROM "clock_timestamp"()) * (1000)::numeric))::bigint), 12, '0'::"text") || '7'::"text") || "substr"("replace"(("gen_random_uuid"())::"text", '-'::"text", ''::"text"), 14, 3)) || "substr"("replace"(("gen_random_uuid"())::"text", '-'::"text", ''::"text"), 17, 16)))::"uuid" NOT NULL,
    "category_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "sort_order" integer DEFAULT 0 NOT NULL,
    "is_visible" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "proficiency" "text" NOT NULL,
    "evidence" "text" NOT NULL,
    CONSTRAINT "skills_proficiency_check" CHECK (("proficiency" = ANY (ARRAY['core'::"text", 'strong'::"text", 'working'::"text", 'exploring'::"text"]))),
    CONSTRAINT "skills_required_fields_nonblank_check" CHECK ((("btrim"("name") <> ''::"text") AND ("btrim"("evidence") <> ''::"text"))),
    CONSTRAINT "skills_sort_order_nonnegative_check" CHECK (("sort_order" >= 0))
);


ALTER TABLE "portfolio"."skills" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "portfolio"."work" (
    "id" "uuid" DEFAULT (((("lpad"("to_hex"(((EXTRACT(epoch FROM "clock_timestamp"()) * (1000)::numeric))::bigint), 12, '0'::"text") || '7'::"text") || "substr"("replace"(("gen_random_uuid"())::"text", '-'::"text", ''::"text"), 14, 3)) || "substr"("replace"(("gen_random_uuid"())::"text", '-'::"text", ''::"text"), 17, 16)))::"uuid" NOT NULL,
    "name" "text" NOT NULL,
    "short_description" "text" NOT NULL,
    "github_link" "text",
    "live_link" "text",
    "sort_order" integer DEFAULT 0 NOT NULL,
    "is_visible" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "slug" "text" NOT NULL,
    "eyebrow" "text" NOT NULL,
    "impact" "text" NOT NULL,
    "contribution" "text" NOT NULL,
    "year_label" "text" NOT NULL,
    "image_alt" "text" NOT NULL,
    "image_url" "text" NOT NULL,
    "tags" "text"[] DEFAULT '{}'::"text"[] NOT NULL,
    "case_study" "jsonb",
    "case_study_published" boolean DEFAULT false NOT NULL,
    CONSTRAINT "work_case_study_publication_check" CHECK (((NOT "case_study_published") OR
CASE
    WHEN (NOT (("case_study" IS NOT NULL) AND ("jsonb_typeof"("case_study") = 'object'::"text") AND ("jsonb_typeof"(("case_study" -> 'problem'::"text")) = 'string'::"text") AND ("jsonb_typeof"(("case_study" -> 'solution'::"text")) = 'string'::"text") AND ("jsonb_typeof"(("case_study" -> 'architecture'::"text")) = 'string'::"text") AND ("jsonb_typeof"(("case_study" -> 'security'::"text")) = 'string'::"text") AND ("jsonb_typeof"(("case_study" -> 'tradeoffs'::"text")) = 'string'::"text") AND ("jsonb_typeof"(("case_study" -> 'outcome'::"text")) = 'string'::"text") AND ("jsonb_typeof"(("case_study" -> 'next_improvement'::"text")) = 'string'::"text") AND ("jsonb_typeof"(("case_study" -> 'decisions'::"text")) = 'array'::"text") AND (NOT "jsonb_path_exists"(("case_study" -> 'decisions'::"text"), 'strict $[*]?(@.type() != "object")'::"jsonpath")) AND (NOT "jsonb_path_exists"(("case_study" -> 'decisions'::"text"), '$[*]?(@."title".type() != "string" || @."detail".type() != "string")'::"jsonpath")))) THEN false
    ELSE (("btrim"(("case_study" ->> 'problem'::"text")) <> ''::"text") AND ("btrim"(("case_study" ->> 'solution'::"text")) <> ''::"text") AND ("btrim"(("case_study" ->> 'architecture'::"text")) <> ''::"text") AND ("btrim"(("case_study" ->> 'security'::"text")) <> ''::"text") AND ("btrim"(("case_study" ->> 'tradeoffs'::"text")) <> ''::"text") AND ("btrim"(("case_study" ->> 'outcome'::"text")) <> ''::"text") AND ("btrim"(("case_study" ->> 'next_improvement'::"text")) <> ''::"text") AND ("jsonb_array_length"(("case_study" -> 'decisions'::"text")) >= 2) AND (NOT "jsonb_path_exists"(("case_study" -> 'decisions'::"text"), '$[*]?(@."title" like_regex "^ *$" || @."detail" like_regex "^ *$")'::"jsonpath")))
END)),
    CONSTRAINT "work_case_study_shape_check" CHECK ((("case_study" IS NULL) OR (("case_study" IS NOT NULL) AND ("jsonb_typeof"("case_study") = 'object'::"text") AND ("jsonb_typeof"(("case_study" -> 'problem'::"text")) = 'string'::"text") AND ("jsonb_typeof"(("case_study" -> 'solution'::"text")) = 'string'::"text") AND ("jsonb_typeof"(("case_study" -> 'architecture'::"text")) = 'string'::"text") AND ("jsonb_typeof"(("case_study" -> 'security'::"text")) = 'string'::"text") AND ("jsonb_typeof"(("case_study" -> 'tradeoffs'::"text")) = 'string'::"text") AND ("jsonb_typeof"(("case_study" -> 'outcome'::"text")) = 'string'::"text") AND ("jsonb_typeof"(("case_study" -> 'next_improvement'::"text")) = 'string'::"text") AND ("jsonb_typeof"(("case_study" -> 'decisions'::"text")) = 'array'::"text") AND (NOT "jsonb_path_exists"(("case_study" -> 'decisions'::"text"), 'strict $[*]?(@.type() != "object")'::"jsonpath")) AND (NOT "jsonb_path_exists"(("case_study" -> 'decisions'::"text"), '$[*]?(@."title".type() != "string" || @."detail".type() != "string")'::"jsonpath"))))),
    CONSTRAINT "work_required_fields_nonblank_check" CHECK ((("btrim"("name") <> ''::"text") AND ("btrim"("short_description") <> ''::"text") AND ("btrim"("slug") <> ''::"text") AND ("btrim"("eyebrow") <> ''::"text") AND ("btrim"("impact") <> ''::"text") AND ("btrim"("contribution") <> ''::"text") AND ("btrim"("year_label") <> ''::"text") AND ("btrim"("image_alt") <> ''::"text") AND ("btrim"("image_url") <> ''::"text"))),
    CONSTRAINT "work_slug_format_check" CHECK (("slug" ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'::"text")),
    CONSTRAINT "work_sort_order_nonnegative_check" CHECK (("sort_order" >= 0)),
    CONSTRAINT "work_tags_items_check" CHECK ((NOT "jsonb_path_exists"("to_jsonb"("tags"), '$[*]?(@ == null || @ like_regex "^ *$")'::"jsonpath")))
);


ALTER TABLE "portfolio"."work" OWNER TO "postgres";


ALTER TABLE ONLY "portfolio"."about"
    ADD CONSTRAINT "about_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "portfolio"."blog_posts"
    ADD CONSTRAINT "blog_posts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "portfolio"."blog_posts"
    ADD CONSTRAINT "blog_posts_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "portfolio"."certificates"
    ADD CONSTRAINT "certificates_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "portfolio"."contact"
    ADD CONSTRAINT "contact_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "portfolio"."contact_rate_limits"
    ADD CONSTRAINT "contact_rate_limits_pkey" PRIMARY KEY ("key_hash");



ALTER TABLE ONLY "portfolio"."education"
    ADD CONSTRAINT "education_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "portfolio"."experience"
    ADD CONSTRAINT "experience_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "portfolio"."hero"
    ADD CONSTRAINT "hero_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "portfolio"."linkedin_posts"
    ADD CONSTRAINT "linkedin_posts_linkedin_post_urn_key" UNIQUE ("linkedin_post_urn");



ALTER TABLE ONLY "portfolio"."linkedin_posts"
    ADD CONSTRAINT "linkedin_posts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "portfolio"."linkedin_posts"
    ADD CONSTRAINT "linkedin_posts_replaces_id_key" UNIQUE ("replaces_id");



ALTER TABLE ONLY "portfolio"."nav_items"
    ADD CONSTRAINT "nav_items_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "portfolio"."section_content"
    ADD CONSTRAINT "section_content_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "portfolio"."skill_categories"
    ADD CONSTRAINT "skill_categories_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "portfolio"."skills"
    ADD CONSTRAINT "skills_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "portfolio"."work"
    ADD CONSTRAINT "work_pkey" PRIMARY KEY ("id");



CREATE INDEX "contact_rate_limits_reset_at_idx" ON "portfolio"."contact_rate_limits" USING "btree" ("reset_at");



CREATE INDEX "idx_blog_published" ON "portfolio"."blog_posts" USING "btree" ("is_published", "is_visible", "published_at" DESC);



CREATE INDEX "idx_certificates_sort_order" ON "portfolio"."certificates" USING "btree" ("sort_order");



CREATE INDEX "idx_education_sort_order" ON "portfolio"."education" USING "btree" ("sort_order");



CREATE INDEX "idx_experience_sort_order" ON "portfolio"."experience" USING "btree" ("sort_order");



CREATE INDEX "idx_nav_items_sort_order" ON "portfolio"."nav_items" USING "btree" ("sort_order");



CREATE INDEX "idx_skill_categories_sort_order" ON "portfolio"."skill_categories" USING "btree" ("sort_order");



CREATE INDEX "idx_skills_sort_order" ON "portfolio"."skills" USING "btree" ("sort_order");



CREATE INDEX "idx_work_sort_order" ON "portfolio"."work" USING "btree" ("sort_order");



CREATE INDEX "linkedin_posts_published_at_idx" ON "portfolio"."linkedin_posts" USING "btree" ("published_at" DESC) WHERE ("published_at" IS NOT NULL);



CREATE INDEX "linkedin_posts_queue_idx" ON "portfolio"."linkedin_posts" USING "btree" ("status", "scheduled_for", "created_at");



CREATE UNIQUE INDEX "portfolio_about_singleton_key" ON "portfolio"."about" USING "btree" ((true));



CREATE UNIQUE INDEX "portfolio_contact_singleton_key" ON "portfolio"."contact" USING "btree" ((true));



CREATE UNIQUE INDEX "portfolio_hero_singleton_key" ON "portfolio"."hero" USING "btree" ((true));



CREATE UNIQUE INDEX "portfolio_nav_items_section_id_key" ON "portfolio"."nav_items" USING "btree" ("section_id");



CREATE UNIQUE INDEX "portfolio_section_content_key_key" ON "portfolio"."section_content" USING "btree" ("section_key");



CREATE UNIQUE INDEX "portfolio_skill_categories_title_key" ON "portfolio"."skill_categories" USING "btree" ("lower"(TRIM(BOTH FROM "title")));



CREATE UNIQUE INDEX "portfolio_skills_category_name_key" ON "portfolio"."skills" USING "btree" ("category_id", "lower"(TRIM(BOTH FROM "name")));



CREATE UNIQUE INDEX "portfolio_work_slug_key" ON "portfolio"."work" USING "btree" ("slug");



CREATE OR REPLACE TRIGGER "about_updated_at" BEFORE UPDATE ON "portfolio"."about" FOR EACH ROW EXECUTE FUNCTION "portfolio"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "certificates_updated_at" BEFORE UPDATE ON "portfolio"."certificates" FOR EACH ROW EXECUTE FUNCTION "portfolio"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "contact_updated_at" BEFORE UPDATE ON "portfolio"."contact" FOR EACH ROW EXECUTE FUNCTION "portfolio"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "education_updated_at" BEFORE UPDATE ON "portfolio"."education" FOR EACH ROW EXECUTE FUNCTION "portfolio"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "experience_updated_at" BEFORE UPDATE ON "portfolio"."experience" FOR EACH ROW EXECUTE FUNCTION "portfolio"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "hero_updated_at" BEFORE UPDATE ON "portfolio"."hero" FOR EACH ROW EXECUTE FUNCTION "portfolio"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "linkedin_posts_updated_at" BEFORE UPDATE ON "portfolio"."linkedin_posts" FOR EACH ROW EXECUTE FUNCTION "foundation"."set_updated_at"();



CREATE OR REPLACE TRIGGER "nav_items_updated_at" BEFORE UPDATE ON "portfolio"."nav_items" FOR EACH ROW EXECUTE FUNCTION "portfolio"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "section_content_updated_at" BEFORE UPDATE ON "portfolio"."section_content" FOR EACH ROW EXECUTE FUNCTION "portfolio"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "skill_categories_updated_at" BEFORE UPDATE ON "portfolio"."skill_categories" FOR EACH ROW EXECUTE FUNCTION "portfolio"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "skills_updated_at" BEFORE UPDATE ON "portfolio"."skills" FOR EACH ROW EXECUTE FUNCTION "portfolio"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_blog_posts_updated_at" BEFORE UPDATE ON "portfolio"."blog_posts" FOR EACH ROW EXECUTE FUNCTION "foundation"."set_updated_at"();



CREATE OR REPLACE TRIGGER "work_updated_at" BEFORE UPDATE ON "portfolio"."work" FOR EACH ROW EXECUTE FUNCTION "portfolio"."update_updated_at_column"();



ALTER TABLE ONLY "portfolio"."linkedin_posts"
    ADD CONSTRAINT "linkedin_posts_replaces_id_fkey" FOREIGN KEY ("replaces_id") REFERENCES "portfolio"."linkedin_posts"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "portfolio"."nav_items"
    ADD CONSTRAINT "nav_items_section_id_fkey" FOREIGN KEY ("section_id") REFERENCES "portfolio"."section_content"("section_key") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "portfolio"."skills"
    ADD CONSTRAINT "skills_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "portfolio"."skill_categories"("id") ON DELETE CASCADE;



CREATE POLICY "Admin LinkedIn create" ON "portfolio"."linkedin_posts" FOR INSERT TO "authenticated" WITH CHECK (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.create'::"text"))) AS "has_capability"));



CREATE POLICY "Admin LinkedIn read" ON "portfolio"."linkedin_posts" FOR SELECT TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.read'::"text"))) AS "has_capability"));



CREATE POLICY "Admin LinkedIn update" ON "portfolio"."linkedin_posts" FOR UPDATE TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.update'::"text"))) AS "has_capability")) WITH CHECK (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.update'::"text"))) AS "has_capability"));



CREATE POLICY "Admin blog create" ON "portfolio"."blog_posts" FOR INSERT TO "authenticated" WITH CHECK (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.create'::"text"))) AS "has_capability"));



CREATE POLICY "Admin blog delete" ON "portfolio"."blog_posts" FOR DELETE TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.delete'::"text"))) AS "has_capability"));



CREATE POLICY "Admin blog read" ON "portfolio"."blog_posts" FOR SELECT TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.read'::"text"))) AS "has_capability"));



CREATE POLICY "Admin blog update" ON "portfolio"."blog_posts" FOR UPDATE TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.update'::"text"))) AS "has_capability")) WITH CHECK (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.update'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content create" ON "portfolio"."about" FOR INSERT TO "authenticated" WITH CHECK (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.create'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content create" ON "portfolio"."certificates" FOR INSERT TO "authenticated" WITH CHECK (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.create'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content create" ON "portfolio"."contact" FOR INSERT TO "authenticated" WITH CHECK (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.create'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content create" ON "portfolio"."education" FOR INSERT TO "authenticated" WITH CHECK (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.create'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content create" ON "portfolio"."experience" FOR INSERT TO "authenticated" WITH CHECK (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.create'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content create" ON "portfolio"."hero" FOR INSERT TO "authenticated" WITH CHECK (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.create'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content create" ON "portfolio"."nav_items" FOR INSERT TO "authenticated" WITH CHECK (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.create'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content create" ON "portfolio"."section_content" FOR INSERT TO "authenticated" WITH CHECK (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.create'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content create" ON "portfolio"."skill_categories" FOR INSERT TO "authenticated" WITH CHECK (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.create'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content create" ON "portfolio"."skills" FOR INSERT TO "authenticated" WITH CHECK (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.create'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content create" ON "portfolio"."work" FOR INSERT TO "authenticated" WITH CHECK (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.create'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content delete" ON "portfolio"."about" FOR DELETE TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.delete'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content delete" ON "portfolio"."certificates" FOR DELETE TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.delete'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content delete" ON "portfolio"."contact" FOR DELETE TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.delete'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content delete" ON "portfolio"."education" FOR DELETE TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.delete'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content delete" ON "portfolio"."experience" FOR DELETE TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.delete'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content delete" ON "portfolio"."hero" FOR DELETE TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.delete'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content delete" ON "portfolio"."nav_items" FOR DELETE TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.delete'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content delete" ON "portfolio"."section_content" FOR DELETE TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.delete'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content delete" ON "portfolio"."skill_categories" FOR DELETE TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.delete'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content delete" ON "portfolio"."skills" FOR DELETE TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.delete'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content delete" ON "portfolio"."work" FOR DELETE TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.delete'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content read" ON "portfolio"."about" FOR SELECT TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.read'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content read" ON "portfolio"."certificates" FOR SELECT TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.read'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content read" ON "portfolio"."contact" FOR SELECT TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.read'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content read" ON "portfolio"."education" FOR SELECT TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.read'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content read" ON "portfolio"."experience" FOR SELECT TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.read'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content read" ON "portfolio"."hero" FOR SELECT TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.read'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content read" ON "portfolio"."nav_items" FOR SELECT TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.read'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content read" ON "portfolio"."section_content" FOR SELECT TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.read'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content read" ON "portfolio"."skill_categories" FOR SELECT TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.read'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content read" ON "portfolio"."skills" FOR SELECT TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.read'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content read" ON "portfolio"."work" FOR SELECT TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.read'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content update" ON "portfolio"."about" FOR UPDATE TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.update'::"text"))) AS "has_capability")) WITH CHECK (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.update'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content update" ON "portfolio"."certificates" FOR UPDATE TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.update'::"text"))) AS "has_capability")) WITH CHECK (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.update'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content update" ON "portfolio"."contact" FOR UPDATE TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.update'::"text"))) AS "has_capability")) WITH CHECK (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.update'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content update" ON "portfolio"."education" FOR UPDATE TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.update'::"text"))) AS "has_capability")) WITH CHECK (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.update'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content update" ON "portfolio"."experience" FOR UPDATE TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.update'::"text"))) AS "has_capability")) WITH CHECK (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.update'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content update" ON "portfolio"."hero" FOR UPDATE TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.update'::"text"))) AS "has_capability")) WITH CHECK (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.update'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content update" ON "portfolio"."nav_items" FOR UPDATE TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.update'::"text"))) AS "has_capability")) WITH CHECK (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.update'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content update" ON "portfolio"."section_content" FOR UPDATE TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.update'::"text"))) AS "has_capability")) WITH CHECK (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.update'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content update" ON "portfolio"."skill_categories" FOR UPDATE TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.update'::"text"))) AS "has_capability")) WITH CHECK (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.update'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content update" ON "portfolio"."skills" FOR UPDATE TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.update'::"text"))) AS "has_capability")) WITH CHECK (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.update'::"text"))) AS "has_capability"));



CREATE POLICY "Admin content update" ON "portfolio"."work" FOR UPDATE TO "authenticated" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.update'::"text"))) AS "has_capability")) WITH CHECK (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.update'::"text"))) AS "has_capability"));



CREATE POLICY "Anyone can read published blog" ON "portfolio"."blog_posts" FOR SELECT USING ((("is_published" = true) AND ("is_visible" = true)));



CREATE POLICY "Public read access" ON "portfolio"."about" FOR SELECT USING (true);



CREATE POLICY "Public read access" ON "portfolio"."certificates" FOR SELECT USING (("is_visible" = true));



CREATE POLICY "Public read access" ON "portfolio"."contact" FOR SELECT USING (true);



CREATE POLICY "Public read access" ON "portfolio"."education" FOR SELECT USING (("is_visible" = true));



CREATE POLICY "Public read access" ON "portfolio"."experience" FOR SELECT USING (("is_visible" = true));



CREATE POLICY "Public read access" ON "portfolio"."hero" FOR SELECT USING (true);



CREATE POLICY "Public read access" ON "portfolio"."nav_items" FOR SELECT USING (("is_visible" AND (EXISTS ( SELECT 1
   FROM "portfolio"."section_content"
  WHERE (("section_content"."section_key" = "nav_items"."section_id") AND "section_content"."is_visible")))));



CREATE POLICY "Public read access" ON "portfolio"."section_content" FOR SELECT TO "anon", "authenticated" USING (true);



CREATE POLICY "Public read access" ON "portfolio"."skill_categories" FOR SELECT USING (("is_visible" = true));



CREATE POLICY "Public read access" ON "portfolio"."skills" FOR SELECT USING (("is_visible" AND (EXISTS ( SELECT 1
   FROM "portfolio"."skill_categories"
  WHERE (("skill_categories"."id" = "skills"."category_id") AND "skill_categories"."is_visible")))));



CREATE POLICY "Public work access" ON "portfolio"."work" FOR SELECT USING (("is_visible" = true));



ALTER TABLE "portfolio"."about" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "portfolio"."blog_posts" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "portfolio"."certificates" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "portfolio"."contact" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "portfolio"."contact_rate_limits" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "contact_rate_limits_transaction_insert" ON "portfolio"."contact_rate_limits" FOR INSERT TO "jg_portfolio" WITH CHECK (true);



CREATE POLICY "contact_rate_limits_transaction_select" ON "portfolio"."contact_rate_limits" FOR SELECT TO "jg_portfolio" USING (true);



CREATE POLICY "contact_rate_limits_transaction_update" ON "portfolio"."contact_rate_limits" FOR UPDATE TO "jg_portfolio" USING (true) WITH CHECK (true);



ALTER TABLE "portfolio"."education" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "portfolio"."experience" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "experience_aggregate_backend_select" ON "portfolio"."experience" FOR SELECT TO "jg_portfolio" USING (true);



ALTER TABLE "portfolio"."hero" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "portfolio"."linkedin_posts" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "portfolio"."nav_items" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "nav_items_backend_insert" ON "portfolio"."nav_items" FOR INSERT TO "jg_admin" WITH CHECK (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.update'::"text"))) AS "exists"));



CREATE POLICY "nav_items_backend_select" ON "portfolio"."nav_items" FOR SELECT TO "jg_admin" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.update'::"text"))) AS "exists"));



CREATE POLICY "nav_items_backend_update" ON "portfolio"."nav_items" FOR UPDATE TO "jg_admin" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.update'::"text"))) AS "exists")) WITH CHECK (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.update'::"text"))) AS "exists"));



ALTER TABLE "portfolio"."section_content" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "section_content_backend_insert" ON "portfolio"."section_content" FOR INSERT TO "jg_admin" WITH CHECK (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.update'::"text"))) AS "exists"));



CREATE POLICY "section_content_backend_select" ON "portfolio"."section_content" FOR SELECT TO "jg_admin" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.update'::"text"))) AS "exists"));



CREATE POLICY "section_content_backend_update" ON "portfolio"."section_content" FOR UPDATE TO "jg_admin" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.update'::"text"))) AS "exists")) WITH CHECK (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'portfolio.content.update'::"text"))) AS "exists"));



ALTER TABLE "portfolio"."skill_categories" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "portfolio"."skills" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "portfolio"."work" ENABLE ROW LEVEL SECURITY;


GRANT USAGE ON SCHEMA "portfolio" TO "anon";
GRANT USAGE ON SCHEMA "portfolio" TO "authenticated";
GRANT USAGE ON SCHEMA "portfolio" TO "service_role";
GRANT USAGE ON SCHEMA "portfolio" TO "jg_admin";
GRANT USAGE ON SCHEMA "portfolio" TO "jg_portfolio";



REVOKE ALL ON FUNCTION "portfolio"."is_complete_work_case_study"("value" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "portfolio"."is_complete_work_case_study"("value" "jsonb") TO "authenticated";
GRANT ALL ON FUNCTION "portfolio"."is_complete_work_case_study"("value" "jsonb") TO "service_role";



REVOKE ALL ON FUNCTION "portfolio"."is_work_case_study_shape"("value" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "portfolio"."is_work_case_study_shape"("value" "jsonb") TO "authenticated";
GRANT ALL ON FUNCTION "portfolio"."is_work_case_study_shape"("value" "jsonb") TO "service_role";



GRANT ALL ON FUNCTION "portfolio"."update_updated_at_column"() TO "service_role";
GRANT ALL ON FUNCTION "portfolio"."update_updated_at_column"() TO "anon";
GRANT ALL ON FUNCTION "portfolio"."update_updated_at_column"() TO "authenticated";



GRANT SELECT ON TABLE "portfolio"."about" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "portfolio"."about" TO "authenticated";
GRANT ALL ON TABLE "portfolio"."about" TO "service_role";



GRANT ALL ON TABLE "portfolio"."blog_posts" TO "authenticated";
GRANT ALL ON TABLE "portfolio"."blog_posts" TO "service_role";
GRANT SELECT ON TABLE "portfolio"."blog_posts" TO "anon";



GRANT SELECT ON TABLE "portfolio"."certificates" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "portfolio"."certificates" TO "authenticated";
GRANT ALL ON TABLE "portfolio"."certificates" TO "service_role";



GRANT SELECT ON TABLE "portfolio"."contact" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "portfolio"."contact" TO "authenticated";
GRANT ALL ON TABLE "portfolio"."contact" TO "service_role";



GRANT ALL ON TABLE "portfolio"."contact_rate_limits" TO "service_role";
GRANT SELECT,INSERT,UPDATE ON TABLE "portfolio"."contact_rate_limits" TO "jg_portfolio";



GRANT SELECT ON TABLE "portfolio"."education" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "portfolio"."education" TO "authenticated";
GRANT ALL ON TABLE "portfolio"."education" TO "service_role";



GRANT SELECT ON TABLE "portfolio"."experience" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "portfolio"."experience" TO "authenticated";
GRANT ALL ON TABLE "portfolio"."experience" TO "service_role";



GRANT SELECT("start_date") ON TABLE "portfolio"."experience" TO "jg_portfolio";



GRANT SELECT("end_date") ON TABLE "portfolio"."experience" TO "jg_portfolio";



GRANT SELECT("count_in_experience") ON TABLE "portfolio"."experience" TO "jg_portfolio";



GRANT SELECT ON TABLE "portfolio"."hero" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "portfolio"."hero" TO "authenticated";
GRANT ALL ON TABLE "portfolio"."hero" TO "service_role";



GRANT ALL ON TABLE "portfolio"."linkedin_posts" TO "service_role";
GRANT SELECT,INSERT,UPDATE ON TABLE "portfolio"."linkedin_posts" TO "authenticated";



GRANT SELECT ON TABLE "portfolio"."nav_items" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "portfolio"."nav_items" TO "authenticated";
GRANT ALL ON TABLE "portfolio"."nav_items" TO "service_role";
GRANT SELECT,INSERT,UPDATE ON TABLE "portfolio"."nav_items" TO "jg_admin";



GRANT SELECT ON TABLE "portfolio"."section_content" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "portfolio"."section_content" TO "authenticated";
GRANT ALL ON TABLE "portfolio"."section_content" TO "service_role";
GRANT SELECT,INSERT,UPDATE ON TABLE "portfolio"."section_content" TO "jg_admin";



GRANT SELECT ON TABLE "portfolio"."skill_categories" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "portfolio"."skill_categories" TO "authenticated";
GRANT ALL ON TABLE "portfolio"."skill_categories" TO "service_role";



GRANT SELECT ON TABLE "portfolio"."skills" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "portfolio"."skills" TO "authenticated";
GRANT ALL ON TABLE "portfolio"."skills" TO "service_role";



GRANT SELECT ON TABLE "portfolio"."work" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "portfolio"."work" TO "authenticated";
GRANT ALL ON TABLE "portfolio"."work" TO "service_role";



ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "portfolio" GRANT SELECT,USAGE ON SEQUENCES TO "service_role";



ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "portfolio" GRANT SELECT ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "portfolio" GRANT SELECT ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "portfolio" GRANT ALL ON TABLES TO "service_role";
