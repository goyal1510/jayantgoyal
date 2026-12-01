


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


CREATE SCHEMA IF NOT EXISTS "iam";


ALTER SCHEMA "iam" OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "iam"."access_audit_events" (
    "id" "uuid" DEFAULT (((("lpad"("to_hex"(((EXTRACT(epoch FROM "clock_timestamp"()) * (1000)::numeric))::bigint), 12, '0'::"text") || '7'::"text") || "substr"("replace"(("gen_random_uuid"())::"text", '-'::"text", ''::"text"), 14, 3)) || "substr"("replace"(("gen_random_uuid"())::"text", '-'::"text", ''::"text"), 17, 16)))::"uuid" NOT NULL,
    "actor_user_id" "uuid",
    "target_user_id" "uuid",
    "product_key" "text",
    "workforce_id" "uuid",
    "action" "text" NOT NULL,
    "subject_type" "text" NOT NULL,
    "subject_key" "text",
    "request_id" "text",
    "source" "text" NOT NULL,
    "metadata" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "occurred_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "access_audit_events_action_check" CHECK ((NULLIF("btrim"("action"), ''::"text") IS NOT NULL)),
    CONSTRAINT "access_audit_events_metadata_check" CHECK (("jsonb_typeof"("metadata") = 'object'::"text")),
    CONSTRAINT "access_audit_events_source_check" CHECK (("source" = ANY (ARRAY['migration'::"text", 'admin_web'::"text", 'trusted_backend'::"text", 'system'::"text"]))),
    CONSTRAINT "access_audit_events_subject_type_check" CHECK ((NULLIF("btrim"("subject_type"), ''::"text") IS NOT NULL))
);


ALTER TABLE "iam"."access_audit_events" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "iam"."access_rules" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "capability_key" "text" NOT NULL,
    "condition" "text" NOT NULL,
    "start_hour" integer,
    "end_hour" integer,
    "enabled" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "access_rules_capability_check" CHECK ((("capability_key" !~~ 'admin.access.%'::"text") AND ("capability_key" <> 'admin.console.enter'::"text"))),
    CONSTRAINT "access_rules_condition_check" CHECK (((("condition" = 'require_mfa'::"text") AND ("start_hour" IS NULL) AND ("end_hour" IS NULL)) OR (("condition" = 'utc_hours'::"text") AND ("start_hour" IS NOT NULL) AND ("end_hour" IS NOT NULL) AND ("start_hour" >= 0) AND ("start_hour" < "end_hour") AND ("end_hour" <= 24)))),
    CONSTRAINT "access_rules_name_check" CHECK ((("length"("btrim"("name")) >= 1) AND ("length"("btrim"("name")) <= 100)))
);


ALTER TABLE "iam"."access_rules" OWNER TO "postgres";


CREATE VIEW "iam"."admin_targets" WITH ("security_barrier"='true', "security_invoker"='false') AS
 SELECT "id"
   FROM "auth"."users";


ALTER VIEW "iam"."admin_targets" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "iam"."capabilities" (
    "key" "text" NOT NULL,
    "product_key" "text" NOT NULL,
    "resource" "text" NOT NULL,
    "action" "text" NOT NULL,
    "description" "text" DEFAULT ''::"text" NOT NULL,
    "is_sensitive" boolean DEFAULT false NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "capabilities_action_check" CHECK (("action" ~ '^[a-z][a-z0-9_]*$'::"text")),
    CONSTRAINT "capabilities_key_check" CHECK (("key" ~ '^[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*$'::"text")),
    CONSTRAINT "capabilities_key_parts_check" CHECK (("key" = (((("product_key" || '.'::"text") || "resource") || '.'::"text") || "action"))),
    CONSTRAINT "capabilities_resource_check" CHECK (("resource" ~ '^[a-z][a-z0-9_]*$'::"text"))
);


ALTER TABLE "iam"."capabilities" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "iam"."product_memberships" (
    "product_key" "text" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "status" "text" DEFAULT 'active'::"text" NOT NULL,
    "valid_from" timestamp with time zone DEFAULT "now"() NOT NULL,
    "expires_at" timestamp with time zone,
    "granted_by" "uuid",
    "granted_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "revoked_by" "uuid",
    "revoked_at" timestamp with time zone,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "product_memberships_expiry_check" CHECK ((("expires_at" IS NULL) OR ("expires_at" > "valid_from"))),
    CONSTRAINT "product_memberships_revocation_check" CHECK (((("status" = 'revoked'::"text") AND ("revoked_at" IS NOT NULL)) OR (("status" <> 'revoked'::"text") AND ("revoked_at" IS NULL) AND ("revoked_by" IS NULL)))),
    CONSTRAINT "product_memberships_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'active'::"text", 'suspended'::"text", 'revoked'::"text"])))
);


ALTER TABLE "iam"."product_memberships" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "iam"."products" (
    "key" "text" NOT NULL,
    "name" "text" NOT NULL,
    "status" "text" DEFAULT 'active'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "products_key_check" CHECK (("key" ~ '^[a-z][a-z0-9_]*$'::"text")),
    CONSTRAINT "products_name_check" CHECK ((NULLIF("btrim"("name"), ''::"text") IS NOT NULL)),
    CONSTRAINT "products_status_check" CHECK (("status" = ANY (ARRAY['active'::"text", 'disabled'::"text"])))
);


ALTER TABLE "iam"."products" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "iam"."profiles" (
    "user_id" "uuid" NOT NULL,
    "first_name" "text" DEFAULT ''::"text" NOT NULL,
    "last_name" "text" DEFAULT ''::"text" NOT NULL,
    "avatar_url" "text",
    "avatar_mode" "text" DEFAULT 'provider'::"text" NOT NULL,
    "avatar_provider" "text",
    "avatar_storage_path" "text",
    "avatar_updated_at" timestamp with time zone,
    "status" "text" DEFAULT 'active'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "profiles_avatar_mode_check" CHECK (("avatar_mode" = ANY (ARRAY['provider'::"text", 'upload'::"text", 'initials'::"text"]))),
    CONSTRAINT "profiles_avatar_upload_path_check" CHECK ((("avatar_mode" <> 'upload'::"text") OR (NULLIF("btrim"("avatar_storage_path"), ''::"text") IS NOT NULL))),
    CONSTRAINT "profiles_status_check" CHECK (("status" = ANY (ARRAY['active'::"text", 'suspended'::"text", 'deactivated'::"text"])))
);


ALTER TABLE "iam"."profiles" OWNER TO "postgres";


CREATE VIEW "iam"."current_products" WITH ("security_barrier"='true', "security_invoker"='false') AS
 SELECT "membership"."product_key"
   FROM (("iam"."product_memberships" "membership"
     JOIN "iam"."profiles" "profile" ON (("profile"."user_id" = "membership"."user_id")))
     JOIN "iam"."products" "product" ON (("product"."key" = "membership"."product_key")))
  WHERE (("membership"."user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("membership"."status" = 'active'::"text") AND ("membership"."valid_from" <= "now"()) AND (("membership"."expires_at" IS NULL) OR ("membership"."expires_at" > "now"())) AND ("profile"."status" = 'active'::"text") AND ("product"."status" = 'active'::"text"));


ALTER VIEW "iam"."current_products" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "iam"."product_role_assignments" (
    "product_key" "text" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "role_key" "text" NOT NULL,
    "assigned_by" "uuid",
    "assigned_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "expires_at" timestamp with time zone,
    CONSTRAINT "product_role_assignments_expiry_check" CHECK ((("expires_at" IS NULL) OR ("expires_at" > "assigned_at")))
);


ALTER TABLE "iam"."product_role_assignments" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "iam"."role_capabilities" (
    "role_key" "text" NOT NULL,
    "capability_key" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "iam"."role_capabilities" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "iam"."user_permission_overrides" (
    "user_id" "uuid" NOT NULL,
    "capability_key" "text" NOT NULL,
    "effect" "text" NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "user_permission_overrides_effect_check" CHECK (("effect" = ANY (ARRAY['allow'::"text", 'deny'::"text"]))),
    CONSTRAINT "user_permission_overrides_protected_check" CHECK ((("capability_key" !~~ 'admin.access.%'::"text") AND ("capability_key" <> 'admin.console.enter'::"text")))
);


ALTER TABLE "iam"."user_permission_overrides" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "iam"."workforce_memberships" (
    "workforce_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "status" "text" DEFAULT 'active'::"text" NOT NULL,
    "joined_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "expires_at" timestamp with time zone,
    "granted_by" "uuid",
    "revoked_by" "uuid",
    "revoked_at" timestamp with time zone,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "workforce_memberships_expiry_check" CHECK ((("expires_at" IS NULL) OR ("expires_at" > "joined_at"))),
    CONSTRAINT "workforce_memberships_revocation_check" CHECK (((("status" = 'revoked'::"text") AND ("revoked_at" IS NOT NULL)) OR (("status" <> 'revoked'::"text") AND ("revoked_at" IS NULL) AND ("revoked_by" IS NULL)))),
    CONSTRAINT "workforce_memberships_status_check" CHECK (("status" = ANY (ARRAY['invited'::"text", 'active'::"text", 'suspended'::"text", 'revoked'::"text"])))
);


ALTER TABLE "iam"."workforce_memberships" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "iam"."workforce_role_assignments" (
    "workforce_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "role_key" "text" NOT NULL,
    "assigned_by" "uuid",
    "assigned_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "expires_at" timestamp with time zone,
    CONSTRAINT "workforce_role_assignments_expiry_check" CHECK ((("expires_at" IS NULL) OR ("expires_at" > "assigned_at")))
);


ALTER TABLE "iam"."workforce_role_assignments" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "iam"."workforces" (
    "id" "uuid" DEFAULT (((("lpad"("to_hex"(((EXTRACT(epoch FROM "clock_timestamp"()) * (1000)::numeric))::bigint), 12, '0'::"text") || '7'::"text") || "substr"("replace"(("gen_random_uuid"())::"text", '-'::"text", ''::"text"), 14, 3)) || "substr"("replace"(("gen_random_uuid"())::"text", '-'::"text", ''::"text"), 17, 16)))::"uuid" NOT NULL,
    "key" "text" NOT NULL,
    "name" "text" NOT NULL,
    "status" "text" DEFAULT 'active'::"text" NOT NULL,
    "owner_user_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "workforces_key_check" CHECK (("key" ~ '^[a-z][a-z0-9_-]*$'::"text")),
    CONSTRAINT "workforces_name_check" CHECK ((NULLIF("btrim"("name"), ''::"text") IS NOT NULL)),
    CONSTRAINT "workforces_status_check" CHECK (("status" = ANY (ARRAY['active'::"text", 'disabled'::"text"])))
);


ALTER TABLE "iam"."workforces" OWNER TO "postgres";


CREATE VIEW "iam"."current_capabilities" WITH ("security_barrier"='true', "security_invoker"='false') AS
 SELECT "key" AS "capability_key"
   FROM "iam"."capabilities" "capability"
  WHERE (("product_key" IN ( SELECT "current_products"."product_key"
           FROM "iam"."current_products")) AND ((EXISTS ( SELECT 1
           FROM "iam"."user_permission_overrides" "o"
          WHERE (("o"."user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("o"."capability_key" = "capability"."key") AND ("o"."effect" = 'allow'::"text")))) OR (EXISTS ( SELECT 1
           FROM (("iam"."product_role_assignments" "assignment"
             JOIN "iam"."product_memberships" "membership" ON ((("membership"."product_key" = "assignment"."product_key") AND ("membership"."user_id" = "assignment"."user_id"))))
             JOIN "iam"."role_capabilities" "role_capability" ON (("role_capability"."role_key" = "assignment"."role_key")))
          WHERE (("assignment"."user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("membership"."status" = 'active'::"text") AND ("membership"."valid_from" <= "now"()) AND (("membership"."expires_at" IS NULL) OR ("membership"."expires_at" > "now"())) AND (("assignment"."expires_at" IS NULL) OR ("assignment"."expires_at" > "now"())) AND ("role_capability"."capability_key" = "capability"."key")))) OR (EXISTS ( SELECT 1
           FROM ((("iam"."workforce_role_assignments" "assignment"
             JOIN "iam"."workforce_memberships" "membership" ON ((("membership"."workforce_id" = "assignment"."workforce_id") AND ("membership"."user_id" = "assignment"."user_id"))))
             JOIN "iam"."workforces" "workforce" ON (("workforce"."id" = "assignment"."workforce_id")))
             JOIN "iam"."role_capabilities" "role_capability" ON (("role_capability"."role_key" = "assignment"."role_key")))
          WHERE (("assignment"."user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("membership"."status" = 'active'::"text") AND ("workforce"."status" = 'active'::"text") AND (("membership"."expires_at" IS NULL) OR ("membership"."expires_at" > "now"())) AND (("assignment"."expires_at" IS NULL) OR ("assignment"."expires_at" > "now"())) AND ("role_capability"."capability_key" = "capability"."key"))))) AND (NOT (EXISTS ( SELECT 1
           FROM "iam"."user_permission_overrides" "o"
          WHERE (("o"."user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("o"."capability_key" = "capability"."key") AND ("o"."effect" = 'deny'::"text"))))) AND (NOT (EXISTS ( SELECT 1
           FROM "iam"."access_rules" "rule"
          WHERE (("rule"."capability_key" = "capability"."key") AND "rule"."enabled" AND (NOT COALESCE(
                CASE "rule"."condition"
                    WHEN 'require_mfa'::"text" THEN (( SELECT ("auth"."jwt"() ->> 'aal'::"text")) = 'aal2'::"text")
                    WHEN 'utc_hours'::"text" THEN ((EXTRACT(hour FROM ("statement_timestamp"() AT TIME ZONE 'UTC'::"text")) >= ("rule"."start_hour")::numeric) AND (EXTRACT(hour FROM ("statement_timestamp"() AT TIME ZONE 'UTC'::"text")) < ("rule"."end_hour")::numeric))
                    ELSE false
                END, false)))))));


ALTER VIEW "iam"."current_capabilities" OWNER TO "postgres";


CREATE VIEW "iam"."current_game_sessions" WITH ("security_barrier"='true', "security_invoker"='false') AS
 SELECT "session_id"
   FROM "studio"."game_session_participants" "participant"
  WHERE (("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("left_at" IS NULL) AND (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'studio.games.read'::"text"))));


ALTER VIEW "iam"."current_game_sessions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "iam"."policy_acceptances" (
    "user_id" "uuid" NOT NULL,
    "policy_version_id" "uuid" NOT NULL,
    "accepted_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "acceptance_source" "text" DEFAULT 'web'::"text" NOT NULL,
    CONSTRAINT "policy_acceptances_source_check" CHECK (("acceptance_source" = ANY (ARRAY['web'::"text", 'native'::"text", 'migration'::"text", 'operator'::"text"])))
);


ALTER TABLE "iam"."policy_acceptances" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "iam"."policy_versions" (
    "id" "uuid" DEFAULT (((("lpad"("to_hex"(((EXTRACT(epoch FROM "clock_timestamp"()) * (1000)::numeric))::bigint), 12, '0'::"text") || '7'::"text") || "substr"("replace"(("gen_random_uuid"())::"text", '-'::"text", ''::"text"), 14, 3)) || "substr"("replace"(("gen_random_uuid"())::"text", '-'::"text", ''::"text"), 17, 16)))::"uuid" NOT NULL,
    "product_key" "text" NOT NULL,
    "policy_key" "text" NOT NULL,
    "version" "text" NOT NULL,
    "effective_at" timestamp with time zone NOT NULL,
    "is_required" boolean DEFAULT true NOT NULL,
    "retired_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "title" "text" DEFAULT ''::"text" NOT NULL,
    "summary" "text" DEFAULT ''::"text" NOT NULL,
    "content" "text" DEFAULT ''::"text" NOT NULL,
    "published_at" timestamp with time zone,
    CONSTRAINT "policy_versions_key_check" CHECK (("policy_key" ~ '^[a-z][a-z0-9_]*$'::"text")),
    CONSTRAINT "policy_versions_published_content_check" CHECK ((("published_at" IS NULL) OR (("length"("btrim"("title")) > 0) AND ("length"("btrim"("content")) > 0)))),
    CONSTRAINT "policy_versions_retirement_check" CHECK ((("retired_at" IS NULL) OR ("retired_at" > "effective_at"))),
    CONSTRAINT "policy_versions_version_check" CHECK ((NULLIF("btrim"("version"), ''::"text") IS NOT NULL))
);


ALTER TABLE "iam"."policy_versions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "iam"."roles" (
    "key" "text" NOT NULL,
    "name" "text" NOT NULL,
    "description" "text" DEFAULT ''::"text" NOT NULL,
    "scope_type" "text" NOT NULL,
    "product_key" "text",
    "workforce_id" "uuid",
    "is_system" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "roles_key_check" CHECK (("key" ~ '^[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*$'::"text")),
    CONSTRAINT "roles_name_check" CHECK ((NULLIF("btrim"("name"), ''::"text") IS NOT NULL)),
    CONSTRAINT "roles_scope_check" CHECK (((("scope_type" = 'product'::"text") AND ("product_key" IS NOT NULL) AND ("workforce_id" IS NULL)) OR (("scope_type" = 'workforce'::"text") AND ("product_key" IS NULL) AND ("workforce_id" IS NOT NULL)))),
    CONSTRAINT "roles_scope_type_check" CHECK (("scope_type" = ANY (ARRAY['product'::"text", 'workforce'::"text"])))
);


ALTER TABLE "iam"."roles" OWNER TO "postgres";


ALTER TABLE ONLY "iam"."access_audit_events"
    ADD CONSTRAINT "access_audit_events_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "iam"."access_rules"
    ADD CONSTRAINT "access_rules_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "iam"."capabilities"
    ADD CONSTRAINT "capabilities_pkey" PRIMARY KEY ("key");



ALTER TABLE ONLY "iam"."policy_acceptances"
    ADD CONSTRAINT "policy_acceptances_pkey" PRIMARY KEY ("user_id", "policy_version_id");



ALTER TABLE ONLY "iam"."policy_versions"
    ADD CONSTRAINT "policy_versions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "iam"."policy_versions"
    ADD CONSTRAINT "policy_versions_product_key_policy_key_version_key" UNIQUE ("product_key", "policy_key", "version");



ALTER TABLE ONLY "iam"."product_memberships"
    ADD CONSTRAINT "product_memberships_pkey" PRIMARY KEY ("product_key", "user_id");



ALTER TABLE ONLY "iam"."product_role_assignments"
    ADD CONSTRAINT "product_role_assignments_pkey" PRIMARY KEY ("product_key", "user_id", "role_key");



ALTER TABLE ONLY "iam"."products"
    ADD CONSTRAINT "products_pkey" PRIMARY KEY ("key");



ALTER TABLE ONLY "iam"."profiles"
    ADD CONSTRAINT "profiles_pkey" PRIMARY KEY ("user_id");



ALTER TABLE ONLY "iam"."role_capabilities"
    ADD CONSTRAINT "role_capabilities_pkey" PRIMARY KEY ("role_key", "capability_key");



ALTER TABLE ONLY "iam"."roles"
    ADD CONSTRAINT "roles_key_product_key_key" UNIQUE ("key", "product_key");



ALTER TABLE ONLY "iam"."roles"
    ADD CONSTRAINT "roles_key_workforce_id_key" UNIQUE ("key", "workforce_id");



ALTER TABLE ONLY "iam"."roles"
    ADD CONSTRAINT "roles_pkey" PRIMARY KEY ("key");



ALTER TABLE ONLY "iam"."user_permission_overrides"
    ADD CONSTRAINT "user_permission_overrides_user_id_capability_key_pk" PRIMARY KEY ("user_id", "capability_key");



ALTER TABLE ONLY "iam"."workforce_memberships"
    ADD CONSTRAINT "workforce_memberships_pkey" PRIMARY KEY ("workforce_id", "user_id");



ALTER TABLE ONLY "iam"."workforce_role_assignments"
    ADD CONSTRAINT "workforce_role_assignments_pkey" PRIMARY KEY ("workforce_id", "user_id", "role_key");



ALTER TABLE ONLY "iam"."workforces"
    ADD CONSTRAINT "workforces_key_key" UNIQUE ("key");



ALTER TABLE ONLY "iam"."workforces"
    ADD CONSTRAINT "workforces_pkey" PRIMARY KEY ("id");



CREATE INDEX "access_audit_events_actor_idx" ON "iam"."access_audit_events" USING "btree" ("actor_user_id", "occurred_at" DESC) WHERE ("actor_user_id" IS NOT NULL);



CREATE INDEX "access_audit_events_occurred_at_idx" ON "iam"."access_audit_events" USING "btree" ("occurred_at" DESC);



CREATE INDEX "access_audit_events_product_idx" ON "iam"."access_audit_events" USING "btree" ("product_key", "occurred_at" DESC) WHERE ("product_key" IS NOT NULL);



CREATE INDEX "access_audit_events_target_idx" ON "iam"."access_audit_events" USING "btree" ("target_user_id", "occurred_at" DESC) WHERE ("target_user_id" IS NOT NULL);



CREATE INDEX "access_audit_events_workforce_idx" ON "iam"."access_audit_events" USING "btree" ("workforce_id", "occurred_at" DESC) WHERE ("workforce_id" IS NOT NULL);



CREATE INDEX "access_rules_capability_idx" ON "iam"."access_rules" USING "btree" ("capability_key") WHERE "enabled";



CREATE INDEX "capabilities_product_key_idx" ON "iam"."capabilities" USING "btree" ("product_key", "key");



CREATE INDEX "policy_acceptances_policy_version_idx" ON "iam"."policy_acceptances" USING "btree" ("policy_version_id", "user_id");



CREATE INDEX "policy_versions_active_product_idx" ON "iam"."policy_versions" USING "btree" ("product_key", "policy_key", "effective_at" DESC) WHERE ("retired_at" IS NULL);



CREATE INDEX "product_memberships_active_expiry_idx" ON "iam"."product_memberships" USING "btree" ("expires_at") WHERE (("status" = 'active'::"text") AND ("expires_at" IS NOT NULL));



CREATE INDEX "product_memberships_granted_by_idx" ON "iam"."product_memberships" USING "btree" ("granted_by") WHERE ("granted_by" IS NOT NULL);



CREATE INDEX "product_memberships_revoked_by_idx" ON "iam"."product_memberships" USING "btree" ("revoked_by") WHERE ("revoked_by" IS NOT NULL);



CREATE INDEX "product_memberships_user_status_idx" ON "iam"."product_memberships" USING "btree" ("user_id", "status", "product_key");



CREATE INDEX "product_role_assignments_assigned_by_idx" ON "iam"."product_role_assignments" USING "btree" ("assigned_by") WHERE ("assigned_by" IS NOT NULL);



CREATE INDEX "product_role_assignments_role_idx" ON "iam"."product_role_assignments" USING "btree" ("role_key", "product_key");



CREATE INDEX "product_role_assignments_user_idx" ON "iam"."product_role_assignments" USING "btree" ("user_id", "product_key", "role_key");



CREATE INDEX "role_capabilities_capability_role_idx" ON "iam"."role_capabilities" USING "btree" ("capability_key", "role_key");



CREATE INDEX "roles_product_key_idx" ON "iam"."roles" USING "btree" ("product_key") WHERE ("product_key" IS NOT NULL);



CREATE INDEX "roles_workforce_id_idx" ON "iam"."roles" USING "btree" ("workforce_id") WHERE ("workforce_id" IS NOT NULL);



CREATE INDEX "workforce_memberships_granted_by_idx" ON "iam"."workforce_memberships" USING "btree" ("granted_by") WHERE ("granted_by" IS NOT NULL);



CREATE INDEX "workforce_memberships_revoked_by_idx" ON "iam"."workforce_memberships" USING "btree" ("revoked_by") WHERE ("revoked_by" IS NOT NULL);



CREATE INDEX "workforce_memberships_user_status_idx" ON "iam"."workforce_memberships" USING "btree" ("user_id", "status", "workforce_id");



CREATE INDEX "workforce_role_assignments_assigned_by_idx" ON "iam"."workforce_role_assignments" USING "btree" ("assigned_by") WHERE ("assigned_by" IS NOT NULL);



CREATE INDEX "workforce_role_assignments_role_idx" ON "iam"."workforce_role_assignments" USING "btree" ("role_key", "workforce_id");



CREATE INDEX "workforce_role_assignments_user_idx" ON "iam"."workforce_role_assignments" USING "btree" ("user_id", "workforce_id", "role_key");



CREATE INDEX "workforces_owner_user_idx" ON "iam"."workforces" USING "btree" ("owner_user_id");



ALTER TABLE ONLY "iam"."access_audit_events"
    ADD CONSTRAINT "access_audit_events_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "iam"."access_audit_events"
    ADD CONSTRAINT "access_audit_events_product_key_fkey" FOREIGN KEY ("product_key") REFERENCES "iam"."products"("key") ON DELETE SET NULL;



ALTER TABLE ONLY "iam"."access_audit_events"
    ADD CONSTRAINT "access_audit_events_target_user_id_fkey" FOREIGN KEY ("target_user_id") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "iam"."access_audit_events"
    ADD CONSTRAINT "access_audit_events_workforce_id_fkey" FOREIGN KEY ("workforce_id") REFERENCES "iam"."workforces"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "iam"."access_rules"
    ADD CONSTRAINT "access_rules_capability_key_capabilities_key_fk" FOREIGN KEY ("capability_key") REFERENCES "iam"."capabilities"("key") ON DELETE RESTRICT;



ALTER TABLE ONLY "iam"."capabilities"
    ADD CONSTRAINT "capabilities_product_key_fkey" FOREIGN KEY ("product_key") REFERENCES "iam"."products"("key") ON DELETE CASCADE;



ALTER TABLE ONLY "iam"."policy_acceptances"
    ADD CONSTRAINT "policy_acceptances_policy_version_id_fkey" FOREIGN KEY ("policy_version_id") REFERENCES "iam"."policy_versions"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "iam"."policy_acceptances"
    ADD CONSTRAINT "policy_acceptances_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "iam"."policy_versions"
    ADD CONSTRAINT "policy_versions_product_key_fkey" FOREIGN KEY ("product_key") REFERENCES "iam"."products"("key") ON DELETE CASCADE;



ALTER TABLE ONLY "iam"."product_memberships"
    ADD CONSTRAINT "product_memberships_granted_by_fkey" FOREIGN KEY ("granted_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "iam"."product_memberships"
    ADD CONSTRAINT "product_memberships_product_key_fkey" FOREIGN KEY ("product_key") REFERENCES "iam"."products"("key") ON DELETE CASCADE;



ALTER TABLE ONLY "iam"."product_memberships"
    ADD CONSTRAINT "product_memberships_revoked_by_fkey" FOREIGN KEY ("revoked_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "iam"."product_memberships"
    ADD CONSTRAINT "product_memberships_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "iam"."product_role_assignments"
    ADD CONSTRAINT "product_role_assignments_assigned_by_fkey" FOREIGN KEY ("assigned_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "iam"."product_role_assignments"
    ADD CONSTRAINT "product_role_assignments_product_key_user_id_fkey" FOREIGN KEY ("product_key", "user_id") REFERENCES "iam"."product_memberships"("product_key", "user_id") ON DELETE CASCADE;



ALTER TABLE ONLY "iam"."product_role_assignments"
    ADD CONSTRAINT "product_role_assignments_role_key_product_key_fkey" FOREIGN KEY ("role_key", "product_key") REFERENCES "iam"."roles"("key", "product_key") ON DELETE CASCADE;



ALTER TABLE ONLY "iam"."profiles"
    ADD CONSTRAINT "profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "iam"."role_capabilities"
    ADD CONSTRAINT "role_capabilities_capability_key_fkey" FOREIGN KEY ("capability_key") REFERENCES "iam"."capabilities"("key") ON DELETE CASCADE;



ALTER TABLE ONLY "iam"."role_capabilities"
    ADD CONSTRAINT "role_capabilities_role_key_fkey" FOREIGN KEY ("role_key") REFERENCES "iam"."roles"("key") ON DELETE CASCADE;



ALTER TABLE ONLY "iam"."roles"
    ADD CONSTRAINT "roles_product_key_fkey" FOREIGN KEY ("product_key") REFERENCES "iam"."products"("key") ON DELETE CASCADE;



ALTER TABLE ONLY "iam"."roles"
    ADD CONSTRAINT "roles_workforce_id_fkey" FOREIGN KEY ("workforce_id") REFERENCES "iam"."workforces"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "iam"."user_permission_overrides"
    ADD CONSTRAINT "user_permission_overrides_capability_key_capabilities_key_fk" FOREIGN KEY ("capability_key") REFERENCES "iam"."capabilities"("key") ON DELETE RESTRICT;



ALTER TABLE ONLY "iam"."user_permission_overrides"
    ADD CONSTRAINT "user_permission_overrides_user_id_profiles_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "iam"."profiles"("user_id") ON DELETE CASCADE;



ALTER TABLE ONLY "iam"."workforce_memberships"
    ADD CONSTRAINT "workforce_memberships_granted_by_fkey" FOREIGN KEY ("granted_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "iam"."workforce_memberships"
    ADD CONSTRAINT "workforce_memberships_revoked_by_fkey" FOREIGN KEY ("revoked_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "iam"."workforce_memberships"
    ADD CONSTRAINT "workforce_memberships_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "iam"."workforce_memberships"
    ADD CONSTRAINT "workforce_memberships_workforce_id_fkey" FOREIGN KEY ("workforce_id") REFERENCES "iam"."workforces"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "iam"."workforce_role_assignments"
    ADD CONSTRAINT "workforce_role_assignments_assigned_by_fkey" FOREIGN KEY ("assigned_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "iam"."workforce_role_assignments"
    ADD CONSTRAINT "workforce_role_assignments_role_key_workforce_id_fkey" FOREIGN KEY ("role_key", "workforce_id") REFERENCES "iam"."roles"("key", "workforce_id") ON DELETE CASCADE;



ALTER TABLE ONLY "iam"."workforce_role_assignments"
    ADD CONSTRAINT "workforce_role_assignments_workforce_id_user_id_fkey" FOREIGN KEY ("workforce_id", "user_id") REFERENCES "iam"."workforce_memberships"("workforce_id", "user_id") ON DELETE CASCADE;



ALTER TABLE ONLY "iam"."workforces"
    ADD CONSTRAINT "workforces_owner_user_id_fkey" FOREIGN KEY ("owner_user_id") REFERENCES "auth"."users"("id") ON DELETE RESTRICT;



ALTER TABLE "iam"."access_audit_events" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "access_audit_events_control_insert" ON "iam"."access_audit_events" FOR INSERT TO "jg_admin" WITH CHECK ((("actor_user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("source" = 'admin_web'::"text") AND ("target_user_id" IS NULL) AND ("subject_type" = ANY (ARRAY['role'::"text", 'access_rule'::"text"])) AND (EXISTS ( SELECT 1
   FROM "iam"."current_capabilities"
  WHERE ("current_capabilities"."capability_key" = 'admin.access.manage'::"text")))));



CREATE POLICY "access_audit_events_control_read" ON "iam"."access_audit_events" FOR SELECT TO "jg_admin" USING ((EXISTS ( SELECT 1
   FROM "iam"."current_capabilities"
  WHERE ("current_capabilities"."capability_key" = 'admin.access.read'::"text"))));



CREATE POLICY "access_audit_events_override_insert" ON "iam"."access_audit_events" FOR INSERT TO "jg_admin" WITH CHECK ((("actor_user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("target_user_id" <> ( SELECT "auth"."uid"() AS "uid")) AND ("source" = 'admin_web'::"text") AND ("subject_type" = 'permission_override'::"text") AND (EXISTS ( SELECT 1
   FROM "iam"."current_capabilities"
  WHERE ("current_capabilities"."capability_key" = 'admin.access.manage'::"text")))));



CREATE POLICY "access_audit_events_transaction_insert" ON "iam"."access_audit_events" FOR INSERT TO "jg_admin" WITH CHECK ((("product_key" = ANY (ARRAY['admin'::"text", 'studio'::"text"])) AND ("actor_user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("target_user_id" <> ( SELECT "auth"."uid"() AS "uid")) AND ("source" = 'admin_web'::"text") AND (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.users.create'::"text"))) AS "exists") OR ( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.users.update'::"text"))) AS "exists") OR ( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.users.delete'::"text"))) AS "exists"))));



ALTER TABLE "iam"."access_rules" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "access_rules_manage" ON "iam"."access_rules" TO "jg_admin" USING ((EXISTS ( SELECT 1
   FROM "iam"."current_capabilities"
  WHERE ("current_capabilities"."capability_key" = 'admin.access.manage'::"text")))) WITH CHECK ((EXISTS ( SELECT 1
   FROM "iam"."current_capabilities"
  WHERE ("current_capabilities"."capability_key" = 'admin.access.manage'::"text"))));



CREATE POLICY "access_rules_read" ON "iam"."access_rules" FOR SELECT TO "jg_admin" USING ((EXISTS ( SELECT 1
   FROM "iam"."current_capabilities"
  WHERE ("current_capabilities"."capability_key" = 'admin.access.read'::"text"))));



ALTER TABLE "iam"."capabilities" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "capabilities_admin_catalog" ON "iam"."capabilities" FOR SELECT TO "jg_admin" USING (true);



CREATE POLICY "capabilities_select_authenticated" ON "iam"."capabilities" FOR SELECT TO "authenticated" USING (true);



ALTER TABLE "iam"."policy_acceptances" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "policy_acceptances_insert_self" ON "iam"."policy_acceptances" FOR INSERT TO "authenticated" WITH CHECK (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "policy_acceptances_select_self_or_access_reader" ON "iam"."policy_acceptances" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) OR ( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.access.read'::"text"))) AS "has_capability")));



ALTER TABLE "iam"."policy_versions" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "policy_versions_admin_insert" ON "iam"."policy_versions" FOR INSERT TO "jg_admin" WITH CHECK ((("published_at" IS NULL) AND ( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.policies.manage'::"text"))) AS "exists")));



CREATE POLICY "policy_versions_admin_read" ON "iam"."policy_versions" FOR SELECT TO "jg_admin" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.policies.manage'::"text"))) AS "exists"));



CREATE POLICY "policy_versions_admin_update_draft" ON "iam"."policy_versions" FOR UPDATE TO "jg_admin" USING ((("published_at" IS NULL) AND ( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.policies.manage'::"text"))) AS "exists"))) WITH CHECK (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.policies.manage'::"text"))) AS "exists"));



CREATE POLICY "policy_versions_public_read" ON "iam"."policy_versions" FOR SELECT TO "anon" USING ((("published_at" IS NOT NULL) AND ("published_at" <= "now"())));



CREATE POLICY "policy_versions_select_authenticated" ON "iam"."policy_versions" FOR SELECT TO "authenticated" USING ((("published_at" IS NOT NULL) OR ( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.policies.manage'::"text"))) AS "exists")));



ALTER TABLE "iam"."product_memberships" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "product_memberships_backend_select" ON "iam"."product_memberships" FOR SELECT TO "jg_admin" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.users.read'::"text"))) AS "exists"));



CREATE POLICY "product_memberships_provision_auth" ON "iam"."product_memberships" FOR INSERT TO "jg_auth", "jg_admin", "jg_studio" WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("product_key" = 'auth'::"text")));



CREATE POLICY "product_memberships_provision_read_self" ON "iam"."product_memberships" FOR SELECT TO "jg_auth", "jg_admin", "jg_studio" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "product_memberships_select_self_or_access_reader" ON "iam"."product_memberships" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) OR ( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.access.read'::"text"))) AS "has_capability")));



CREATE POLICY "product_memberships_transaction_insert" ON "iam"."product_memberships" FOR INSERT TO "jg_admin" WITH CHECK ((("product_key" = ANY (ARRAY['admin'::"text", 'portfolio'::"text", 'studio'::"text"])) AND ("user_id" <> ( SELECT "auth"."uid"() AS "uid")) AND (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.users.create'::"text"))) AS "exists") OR ( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.users.update'::"text"))) AS "exists") OR ( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.users.delete'::"text"))) AS "exists"))));



CREATE POLICY "product_memberships_transaction_select" ON "iam"."product_memberships" FOR SELECT TO "jg_admin" USING ((("product_key" = ANY (ARRAY['admin'::"text", 'portfolio'::"text", 'studio'::"text"])) AND ("user_id" <> ( SELECT "auth"."uid"() AS "uid")) AND (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.users.create'::"text"))) AS "exists") OR ( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.users.update'::"text"))) AS "exists") OR ( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.users.delete'::"text"))) AS "exists"))));



CREATE POLICY "product_memberships_transaction_update" ON "iam"."product_memberships" FOR UPDATE TO "jg_admin" USING ((("product_key" = ANY (ARRAY['admin'::"text", 'portfolio'::"text", 'studio'::"text"])) AND ("user_id" <> ( SELECT "auth"."uid"() AS "uid")) AND (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.users.create'::"text"))) AS "exists") OR ( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.users.update'::"text"))) AS "exists") OR ( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.users.delete'::"text"))) AS "exists")))) WITH CHECK ((("product_key" = ANY (ARRAY['admin'::"text", 'portfolio'::"text", 'studio'::"text"])) AND ("user_id" <> ( SELECT "auth"."uid"() AS "uid")) AND (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.users.create'::"text"))) AS "exists") OR ( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.users.update'::"text"))) AS "exists") OR ( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.users.delete'::"text"))) AS "exists"))));



ALTER TABLE "iam"."product_role_assignments" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "product_role_assignments_backend_select" ON "iam"."product_role_assignments" FOR SELECT TO "jg_admin" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.users.read'::"text"))) AS "exists"));



CREATE POLICY "product_role_assignments_select_self_or_access_reader" ON "iam"."product_role_assignments" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) OR ( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.access.read'::"text"))) AS "has_capability")));



CREATE POLICY "product_role_assignments_transaction_delete" ON "iam"."product_role_assignments" FOR DELETE TO "jg_admin" USING ((("product_key" = ANY (ARRAY['admin'::"text", 'studio'::"text"])) AND ("user_id" <> ( SELECT "auth"."uid"() AS "uid")) AND (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.users.create'::"text"))) AS "exists") OR ( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.users.update'::"text"))) AS "exists") OR ( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.users.delete'::"text"))) AS "exists"))));



CREATE POLICY "product_role_assignments_transaction_insert" ON "iam"."product_role_assignments" FOR INSERT TO "jg_admin" WITH CHECK ((("product_key" = ANY (ARRAY['admin'::"text", 'studio'::"text"])) AND ("user_id" <> ( SELECT "auth"."uid"() AS "uid")) AND (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.users.create'::"text"))) AS "exists") OR ( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.users.update'::"text"))) AS "exists") OR ( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.users.delete'::"text"))) AS "exists"))));



CREATE POLICY "product_role_assignments_transaction_select" ON "iam"."product_role_assignments" FOR SELECT TO "jg_admin" USING ((("product_key" = ANY (ARRAY['admin'::"text", 'studio'::"text"])) AND ("user_id" <> ( SELECT "auth"."uid"() AS "uid")) AND (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.users.create'::"text"))) AS "exists") OR ( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.users.update'::"text"))) AS "exists") OR ( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.users.delete'::"text"))) AS "exists"))));



ALTER TABLE "iam"."products" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "products_matrix_read" ON "iam"."products" FOR SELECT TO "jg_admin" USING ((EXISTS ( SELECT 1
   FROM "iam"."current_capabilities"
  WHERE ("current_capabilities"."capability_key" = 'admin.access.read'::"text"))));



CREATE POLICY "products_select_authenticated" ON "iam"."products" FOR SELECT TO "authenticated" USING (true);



ALTER TABLE "iam"."profiles" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "profiles_backend_select" ON "iam"."profiles" FOR SELECT TO "jg_admin" USING (( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.users.read'::"text"))) AS "exists"));



CREATE POLICY "profiles_provision_read_self" ON "iam"."profiles" FOR SELECT TO "jg_auth", "jg_admin", "jg_studio" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "profiles_provision_self" ON "iam"."profiles" FOR INSERT TO "jg_auth", "jg_admin", "jg_studio" WITH CHECK (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "profiles_select_self_or_user_reader" ON "iam"."profiles" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) OR ( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.users.read'::"text"))) AS "has_capability")));



CREATE POLICY "profiles_update_self" ON "iam"."profiles" FOR UPDATE TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid"))) WITH CHECK (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



ALTER TABLE "iam"."role_capabilities" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "role_capabilities_admin_manage" ON "iam"."role_capabilities" TO "jg_admin" USING (((EXISTS ( SELECT 1
   FROM "iam"."roles" "r"
  WHERE (("r"."key" = "role_capabilities"."role_key") AND (NOT "r"."is_system")))) AND (EXISTS ( SELECT 1
   FROM "iam"."current_capabilities"
  WHERE ("current_capabilities"."capability_key" = 'admin.access.manage'::"text"))))) WITH CHECK ((("capability_key" !~~ 'admin.access.%'::"text") AND (EXISTS ( SELECT 1
   FROM ("iam"."roles" "r"
     JOIN "iam"."capabilities" "c" ON (("c"."key" = "role_capabilities"."capability_key")))
  WHERE (("r"."key" = "role_capabilities"."role_key") AND (NOT "r"."is_system") AND (("c"."product_key" = "r"."product_key") OR (("r"."product_key" = 'admin'::"text") AND ("c"."product_key" = 'portfolio'::"text")))))) AND (EXISTS ( SELECT 1
   FROM "iam"."current_capabilities"
  WHERE ("current_capabilities"."capability_key" = 'admin.access.manage'::"text")))));



CREATE POLICY "role_capabilities_admin_read" ON "iam"."role_capabilities" FOR SELECT TO "jg_admin" USING ((EXISTS ( SELECT 1
   FROM "iam"."current_capabilities"
  WHERE ("current_capabilities"."capability_key" = 'admin.access.read'::"text"))));



CREATE POLICY "role_capabilities_select_authenticated" ON "iam"."role_capabilities" FOR SELECT TO "authenticated" USING (true);



ALTER TABLE "iam"."roles" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "roles_admin_manage" ON "iam"."roles" TO "jg_admin" USING (((NOT "is_system") AND (EXISTS ( SELECT 1
   FROM "iam"."current_capabilities"
  WHERE ("current_capabilities"."capability_key" = 'admin.access.manage'::"text"))))) WITH CHECK (((NOT "is_system") AND ("scope_type" = 'product'::"text") AND ("product_key" = ANY (ARRAY['admin'::"text", 'studio'::"text"])) AND (EXISTS ( SELECT 1
   FROM "iam"."current_capabilities"
  WHERE ("current_capabilities"."capability_key" = 'admin.access.manage'::"text")))));



CREATE POLICY "roles_admin_read" ON "iam"."roles" FOR SELECT TO "jg_admin" USING (true);



CREATE POLICY "roles_select_authenticated" ON "iam"."roles" FOR SELECT TO "authenticated" USING (true);



ALTER TABLE "iam"."user_permission_overrides" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "user_permission_overrides_manage" ON "iam"."user_permission_overrides" TO "jg_admin" USING ((("user_id" <> ( SELECT "auth"."uid"() AS "uid")) AND (EXISTS ( SELECT 1
   FROM "iam"."current_capabilities"
  WHERE ("current_capabilities"."capability_key" = 'admin.access.manage'::"text"))))) WITH CHECK ((("user_id" <> ( SELECT "auth"."uid"() AS "uid")) AND (EXISTS ( SELECT 1
   FROM "iam"."current_capabilities"
  WHERE ("current_capabilities"."capability_key" = 'admin.access.manage'::"text")))));



CREATE POLICY "user_permission_overrides_read" ON "iam"."user_permission_overrides" FOR SELECT TO "jg_admin" USING ((EXISTS ( SELECT 1
   FROM "iam"."current_capabilities"
  WHERE ("current_capabilities"."capability_key" = 'admin.access.read'::"text"))));



ALTER TABLE "iam"."workforce_memberships" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "workforce_memberships_matrix_read" ON "iam"."workforce_memberships" FOR SELECT TO "jg_admin" USING ((EXISTS ( SELECT 1
   FROM "iam"."current_capabilities"
  WHERE ("current_capabilities"."capability_key" = 'admin.access.read'::"text"))));



CREATE POLICY "workforce_memberships_select_self_or_access_reader" ON "iam"."workforce_memberships" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) OR ( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.access.read'::"text"))) AS "has_capability")));



ALTER TABLE "iam"."workforce_role_assignments" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "workforce_role_assignments_matrix_read" ON "iam"."workforce_role_assignments" FOR SELECT TO "jg_admin" USING ((EXISTS ( SELECT 1
   FROM "iam"."current_capabilities"
  WHERE ("current_capabilities"."capability_key" = 'admin.access.read'::"text"))));



CREATE POLICY "workforce_role_assignments_select_self_or_access_reader" ON "iam"."workforce_role_assignments" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) OR ( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.access.read'::"text"))) AS "has_capability")));



ALTER TABLE "iam"."workforces" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "workforces_matrix_read" ON "iam"."workforces" FOR SELECT TO "jg_admin" USING ((EXISTS ( SELECT 1
   FROM "iam"."current_capabilities"
  WHERE ("current_capabilities"."capability_key" = 'admin.access.read'::"text"))));



CREATE POLICY "workforces_select_members_or_access_reader" ON "iam"."workforces" FOR SELECT TO "authenticated" USING (((EXISTS ( SELECT 1
   FROM "iam"."workforce_memberships" "membership"
  WHERE (("membership"."workforce_id" = "workforces"."id") AND ("membership"."user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("membership"."status" = 'active'::"text")))) OR ( SELECT (EXISTS ( SELECT 1
           FROM "iam"."current_capabilities"
          WHERE ("current_capabilities"."capability_key" = 'admin.access.read'::"text"))) AS "has_capability")));



GRANT USAGE ON SCHEMA "iam" TO "authenticated";
GRANT USAGE ON SCHEMA "iam" TO "service_role";
GRANT USAGE ON SCHEMA "iam" TO "jg_studio";
GRANT USAGE ON SCHEMA "iam" TO "jg_admin";
GRANT USAGE ON SCHEMA "iam" TO "jg_auth";
GRANT USAGE ON SCHEMA "iam" TO "anon";
GRANT USAGE ON SCHEMA "iam" TO "jg_portfolio";



GRANT ALL ON TABLE "iam"."access_audit_events" TO "service_role";
GRANT SELECT,INSERT ON TABLE "iam"."access_audit_events" TO "jg_admin";



GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "iam"."access_rules" TO "jg_admin";



GRANT SELECT ON TABLE "iam"."admin_targets" TO "jg_admin";
GRANT SELECT ON TABLE "iam"."admin_targets" TO "service_role";



GRANT SELECT ON TABLE "iam"."capabilities" TO "authenticated";
GRANT ALL ON TABLE "iam"."capabilities" TO "service_role";
GRANT SELECT ON TABLE "iam"."capabilities" TO "jg_admin";



GRANT SELECT ON TABLE "iam"."product_memberships" TO "authenticated";
GRANT ALL ON TABLE "iam"."product_memberships" TO "service_role";
GRANT SELECT,INSERT,UPDATE ON TABLE "iam"."product_memberships" TO "jg_admin";



GRANT INSERT("product_key") ON TABLE "iam"."product_memberships" TO "jg_admin";
GRANT SELECT("product_key"),INSERT("product_key") ON TABLE "iam"."product_memberships" TO "jg_auth";
GRANT SELECT("product_key"),INSERT("product_key") ON TABLE "iam"."product_memberships" TO "jg_studio";



GRANT INSERT("user_id") ON TABLE "iam"."product_memberships" TO "jg_admin";
GRANT SELECT("user_id"),INSERT("user_id") ON TABLE "iam"."product_memberships" TO "jg_auth";
GRANT SELECT("user_id"),INSERT("user_id") ON TABLE "iam"."product_memberships" TO "jg_studio";



GRANT SELECT ON TABLE "iam"."products" TO "authenticated";
GRANT ALL ON TABLE "iam"."products" TO "service_role";
GRANT SELECT ON TABLE "iam"."products" TO "jg_admin";



GRANT SELECT ON TABLE "iam"."profiles" TO "authenticated";
GRANT ALL ON TABLE "iam"."profiles" TO "service_role";
GRANT SELECT ON TABLE "iam"."profiles" TO "jg_admin";



GRANT INSERT("user_id") ON TABLE "iam"."profiles" TO "jg_admin";
GRANT SELECT("user_id"),INSERT("user_id") ON TABLE "iam"."profiles" TO "jg_auth";
GRANT SELECT("user_id"),INSERT("user_id") ON TABLE "iam"."profiles" TO "jg_studio";



GRANT UPDATE("first_name") ON TABLE "iam"."profiles" TO "authenticated";



GRANT UPDATE("last_name") ON TABLE "iam"."profiles" TO "authenticated";



GRANT UPDATE("avatar_url") ON TABLE "iam"."profiles" TO "authenticated";



GRANT UPDATE("avatar_mode") ON TABLE "iam"."profiles" TO "authenticated";



GRANT UPDATE("avatar_provider") ON TABLE "iam"."profiles" TO "authenticated";



GRANT UPDATE("avatar_storage_path") ON TABLE "iam"."profiles" TO "authenticated";



GRANT UPDATE("avatar_updated_at") ON TABLE "iam"."profiles" TO "authenticated";



GRANT UPDATE("updated_at") ON TABLE "iam"."profiles" TO "authenticated";



GRANT SELECT ON TABLE "iam"."current_products" TO "authenticated";
GRANT SELECT ON TABLE "iam"."current_products" TO "service_role";
GRANT SELECT ON TABLE "iam"."current_products" TO "jg_admin";
GRANT SELECT ON TABLE "iam"."current_products" TO "jg_auth";
GRANT SELECT ON TABLE "iam"."current_products" TO "jg_studio";



GRANT SELECT ON TABLE "iam"."product_role_assignments" TO "authenticated";
GRANT ALL ON TABLE "iam"."product_role_assignments" TO "service_role";
GRANT SELECT,INSERT,DELETE ON TABLE "iam"."product_role_assignments" TO "jg_admin";



GRANT SELECT ON TABLE "iam"."role_capabilities" TO "authenticated";
GRANT ALL ON TABLE "iam"."role_capabilities" TO "service_role";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "iam"."role_capabilities" TO "jg_admin";



GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "iam"."user_permission_overrides" TO "jg_admin";



GRANT SELECT ON TABLE "iam"."workforce_memberships" TO "authenticated";
GRANT ALL ON TABLE "iam"."workforce_memberships" TO "service_role";
GRANT SELECT ON TABLE "iam"."workforce_memberships" TO "jg_admin";



GRANT SELECT ON TABLE "iam"."workforce_role_assignments" TO "authenticated";
GRANT ALL ON TABLE "iam"."workforce_role_assignments" TO "service_role";
GRANT SELECT ON TABLE "iam"."workforce_role_assignments" TO "jg_admin";



GRANT SELECT ON TABLE "iam"."workforces" TO "authenticated";
GRANT ALL ON TABLE "iam"."workforces" TO "service_role";
GRANT SELECT ON TABLE "iam"."workforces" TO "jg_admin";



GRANT SELECT ON TABLE "iam"."current_capabilities" TO "authenticated";
GRANT SELECT ON TABLE "iam"."current_capabilities" TO "service_role";
GRANT SELECT ON TABLE "iam"."current_capabilities" TO "jg_admin";
GRANT SELECT ON TABLE "iam"."current_capabilities" TO "jg_auth";
GRANT SELECT ON TABLE "iam"."current_capabilities" TO "jg_studio";



GRANT SELECT ON TABLE "iam"."current_game_sessions" TO "authenticated";
GRANT SELECT ON TABLE "iam"."current_game_sessions" TO "service_role";
GRANT SELECT ON TABLE "iam"."current_game_sessions" TO "jg_admin";
GRANT SELECT ON TABLE "iam"."current_game_sessions" TO "jg_auth";
GRANT SELECT ON TABLE "iam"."current_game_sessions" TO "jg_studio";



GRANT SELECT,INSERT ON TABLE "iam"."policy_acceptances" TO "authenticated";
GRANT ALL ON TABLE "iam"."policy_acceptances" TO "service_role";



GRANT SELECT ON TABLE "iam"."policy_versions" TO "authenticated";
GRANT ALL ON TABLE "iam"."policy_versions" TO "service_role";
GRANT SELECT ON TABLE "iam"."policy_versions" TO "anon";
GRANT SELECT,INSERT,UPDATE ON TABLE "iam"."policy_versions" TO "jg_admin";



GRANT SELECT ON TABLE "iam"."roles" TO "authenticated";
GRANT ALL ON TABLE "iam"."roles" TO "service_role";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "iam"."roles" TO "jg_admin";
