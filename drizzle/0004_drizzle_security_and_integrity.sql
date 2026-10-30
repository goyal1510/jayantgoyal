-- Compatible expansion: deploy replacements before retiring functions and browser writes.
ALTER TABLE "portfolio"."about" DROP CONSTRAINT "about_personal_shape_check";
--> statement-breakpoint
ALTER TABLE "portfolio"."about" DROP CONSTRAINT "about_principles_shape_check";
--> statement-breakpoint
ALTER TABLE "portfolio"."about" DROP CONSTRAINT "about_story_items_check";
--> statement-breakpoint
ALTER TABLE "portfolio"."blog_posts" DROP CONSTRAINT "blog_posts_tags_items_check";
--> statement-breakpoint
ALTER TABLE "portfolio"."contact" DROP CONSTRAINT "contact_socials_shape_check";
--> statement-breakpoint
ALTER TABLE "portfolio"."experience" DROP CONSTRAINT "experience_bullets_items_check";
--> statement-breakpoint
ALTER TABLE "portfolio"."work" DROP CONSTRAINT "work_case_study_publication_check";
--> statement-breakpoint
ALTER TABLE "portfolio"."work" DROP CONSTRAINT "work_case_study_shape_check";
--> statement-breakpoint
ALTER TABLE "portfolio"."work" DROP CONSTRAINT "work_tags_items_check";
--> statement-breakpoint
ALTER TABLE "iam"."access_audit_events" ALTER COLUMN "id" SET DEFAULT ((lpad(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint),12,'0') || '7' || substr(replace(gen_random_uuid()::text,'-',''),14,3) || substr(replace(gen_random_uuid()::text,'-',''),17,16))::uuid);
--> statement-breakpoint
ALTER TABLE "iam"."policy_versions" ALTER COLUMN "id" SET DEFAULT ((lpad(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint),12,'0') || '7' || substr(replace(gen_random_uuid()::text,'-',''),14,3) || substr(replace(gen_random_uuid()::text,'-',''),17,16))::uuid);
--> statement-breakpoint
ALTER TABLE "iam"."workforces" ALTER COLUMN "id" SET DEFAULT ((lpad(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint),12,'0') || '7' || substr(replace(gen_random_uuid()::text,'-',''),14,3) || substr(replace(gen_random_uuid()::text,'-',''),17,16))::uuid);
--> statement-breakpoint
ALTER TABLE "portfolio"."about" ALTER COLUMN "id" SET DEFAULT ((lpad(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint),12,'0') || '7' || substr(replace(gen_random_uuid()::text,'-',''),14,3) || substr(replace(gen_random_uuid()::text,'-',''),17,16))::uuid);
--> statement-breakpoint
ALTER TABLE "portfolio"."blog_posts" ALTER COLUMN "id" SET DEFAULT ((lpad(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint),12,'0') || '7' || substr(replace(gen_random_uuid()::text,'-',''),14,3) || substr(replace(gen_random_uuid()::text,'-',''),17,16))::uuid);
--> statement-breakpoint
ALTER TABLE "portfolio"."certificates" ALTER COLUMN "id" SET DEFAULT ((lpad(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint),12,'0') || '7' || substr(replace(gen_random_uuid()::text,'-',''),14,3) || substr(replace(gen_random_uuid()::text,'-',''),17,16))::uuid);
--> statement-breakpoint
ALTER TABLE "portfolio"."contact" ALTER COLUMN "id" SET DEFAULT ((lpad(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint),12,'0') || '7' || substr(replace(gen_random_uuid()::text,'-',''),14,3) || substr(replace(gen_random_uuid()::text,'-',''),17,16))::uuid);
--> statement-breakpoint
ALTER TABLE "portfolio"."education" ALTER COLUMN "id" SET DEFAULT ((lpad(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint),12,'0') || '7' || substr(replace(gen_random_uuid()::text,'-',''),14,3) || substr(replace(gen_random_uuid()::text,'-',''),17,16))::uuid);
--> statement-breakpoint
ALTER TABLE "portfolio"."experience" ALTER COLUMN "id" SET DEFAULT ((lpad(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint),12,'0') || '7' || substr(replace(gen_random_uuid()::text,'-',''),14,3) || substr(replace(gen_random_uuid()::text,'-',''),17,16))::uuid);
--> statement-breakpoint
ALTER TABLE "portfolio"."hero" ALTER COLUMN "id" SET DEFAULT ((lpad(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint),12,'0') || '7' || substr(replace(gen_random_uuid()::text,'-',''),14,3) || substr(replace(gen_random_uuid()::text,'-',''),17,16))::uuid);
--> statement-breakpoint
ALTER TABLE "portfolio"."linkedin_posts" ALTER COLUMN "id" SET DEFAULT ((lpad(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint),12,'0') || '7' || substr(replace(gen_random_uuid()::text,'-',''),14,3) || substr(replace(gen_random_uuid()::text,'-',''),17,16))::uuid);
--> statement-breakpoint
ALTER TABLE "portfolio"."nav_items" ALTER COLUMN "id" SET DEFAULT ((lpad(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint),12,'0') || '7' || substr(replace(gen_random_uuid()::text,'-',''),14,3) || substr(replace(gen_random_uuid()::text,'-',''),17,16))::uuid);
--> statement-breakpoint
ALTER TABLE "portfolio"."section_content" ALTER COLUMN "id" SET DEFAULT ((lpad(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint),12,'0') || '7' || substr(replace(gen_random_uuid()::text,'-',''),14,3) || substr(replace(gen_random_uuid()::text,'-',''),17,16))::uuid);
--> statement-breakpoint
ALTER TABLE "portfolio"."skill_categories" ALTER COLUMN "id" SET DEFAULT ((lpad(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint),12,'0') || '7' || substr(replace(gen_random_uuid()::text,'-',''),14,3) || substr(replace(gen_random_uuid()::text,'-',''),17,16))::uuid);
--> statement-breakpoint
ALTER TABLE "portfolio"."skills" ALTER COLUMN "id" SET DEFAULT ((lpad(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint),12,'0') || '7' || substr(replace(gen_random_uuid()::text,'-',''),14,3) || substr(replace(gen_random_uuid()::text,'-',''),17,16))::uuid);
--> statement-breakpoint
ALTER TABLE "portfolio"."work" ALTER COLUMN "id" SET DEFAULT ((lpad(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint),12,'0') || '7' || substr(replace(gen_random_uuid()::text,'-',''),14,3) || substr(replace(gen_random_uuid()::text,'-',''),17,16))::uuid);
--> statement-breakpoint
ALTER TABLE "studio"."file_entries" ALTER COLUMN "id" SET DEFAULT ((lpad(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint),12,'0') || '7' || substr(replace(gen_random_uuid()::text,'-',''),14,3) || substr(replace(gen_random_uuid()::text,'-',''),17,16))::uuid);
--> statement-breakpoint
ALTER TABLE "studio"."finance_accounts" ALTER COLUMN "id" SET DEFAULT ((lpad(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint),12,'0') || '7' || substr(replace(gen_random_uuid()::text,'-',''),14,3) || substr(replace(gen_random_uuid()::text,'-',''),17,16))::uuid);
--> statement-breakpoint
ALTER TABLE "studio"."finance_budgets" ALTER COLUMN "id" SET DEFAULT ((lpad(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint),12,'0') || '7' || substr(replace(gen_random_uuid()::text,'-',''),14,3) || substr(replace(gen_random_uuid()::text,'-',''),17,16))::uuid);
--> statement-breakpoint
ALTER TABLE "studio"."finance_categories" ALTER COLUMN "id" SET DEFAULT ((lpad(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint),12,'0') || '7' || substr(replace(gen_random_uuid()::text,'-',''),14,3) || substr(replace(gen_random_uuid()::text,'-',''),17,16))::uuid);
--> statement-breakpoint
ALTER TABLE "studio"."finance_transactions" ALTER COLUMN "id" SET DEFAULT ((lpad(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint),12,'0') || '7' || substr(replace(gen_random_uuid()::text,'-',''),14,3) || substr(replace(gen_random_uuid()::text,'-',''),17,16))::uuid);
--> statement-breakpoint
ALTER TABLE "studio"."game_session_moves" ALTER COLUMN "id" SET DEFAULT ((lpad(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint),12,'0') || '7' || substr(replace(gen_random_uuid()::text,'-',''),14,3) || substr(replace(gen_random_uuid()::text,'-',''),17,16))::uuid);
--> statement-breakpoint
ALTER TABLE "studio"."game_session_participants" ALTER COLUMN "id" SET DEFAULT ((lpad(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint),12,'0') || '7' || substr(replace(gen_random_uuid()::text,'-',''),14,3) || substr(replace(gen_random_uuid()::text,'-',''),17,16))::uuid);
--> statement-breakpoint
ALTER TABLE "studio"."game_session_results" ALTER COLUMN "id" SET DEFAULT ((lpad(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint),12,'0') || '7' || substr(replace(gen_random_uuid()::text,'-',''),14,3) || substr(replace(gen_random_uuid()::text,'-',''),17,16))::uuid);
--> statement-breakpoint
ALTER TABLE "studio"."game_sessions" ALTER COLUMN "id" SET DEFAULT ((lpad(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint),12,'0') || '7' || substr(replace(gen_random_uuid()::text,'-',''),14,3) || substr(replace(gen_random_uuid()::text,'-',''),17,16))::uuid);
--> statement-breakpoint
ALTER TABLE "studio"."scratchpad_boards" ALTER COLUMN "id" SET DEFAULT ((lpad(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint),12,'0') || '7' || substr(replace(gen_random_uuid()::text,'-',''),14,3) || substr(replace(gen_random_uuid()::text,'-',''),17,16))::uuid);
--> statement-breakpoint
ALTER TABLE "studio"."scratchpad_entries" ALTER COLUMN "id" SET DEFAULT ((lpad(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint),12,'0') || '7' || substr(replace(gen_random_uuid()::text,'-',''),14,3) || substr(replace(gen_random_uuid()::text,'-',''),17,16))::uuid);
--> statement-breakpoint
ALTER TABLE "studio"."scratchpad_links" ALTER COLUMN "id" SET DEFAULT ((lpad(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint),12,'0') || '7' || substr(replace(gen_random_uuid()::text,'-',''),14,3) || substr(replace(gen_random_uuid()::text,'-',''),17,16))::uuid);
--> statement-breakpoint
ALTER TABLE "studio"."scratchpad_statuses" ALTER COLUMN "id" SET DEFAULT ((lpad(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint),12,'0') || '7' || substr(replace(gen_random_uuid()::text,'-',''),14,3) || substr(replace(gen_random_uuid()::text,'-',''),17,16))::uuid);
--> statement-breakpoint
ALTER TABLE "studio"."scratchpad_tags" ALTER COLUMN "id" SET DEFAULT ((lpad(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint),12,'0') || '7' || substr(replace(gen_random_uuid()::text,'-',''),14,3) || substr(replace(gen_random_uuid()::text,'-',''),17,16))::uuid);
--> statement-breakpoint
ALTER TABLE "studio"."tool_favorites" ALTER COLUMN "id" SET DEFAULT ((lpad(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint),12,'0') || '7' || substr(replace(gen_random_uuid()::text,'-',''),14,3) || substr(replace(gen_random_uuid()::text,'-',''),17,16))::uuid);
--> statement-breakpoint
ALTER TABLE "studio"."tool_history" ALTER COLUMN "id" SET DEFAULT ((lpad(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint),12,'0') || '7' || substr(replace(gen_random_uuid()::text,'-',''),14,3) || substr(replace(gen_random_uuid()::text,'-',''),17,16))::uuid);
--> statement-breakpoint
ALTER TABLE "studio"."typing_test_results" ALTER COLUMN "id" SET DEFAULT ((lpad(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint),12,'0') || '7' || substr(replace(gen_random_uuid()::text,'-',''),14,3) || substr(replace(gen_random_uuid()::text,'-',''),17,16))::uuid);
--> statement-breakpoint
ALTER TABLE "portfolio"."about" ADD CONSTRAINT "about_personal_shape_check" CHECK (case when personal is null then null when jsonb_typeof(personal) <> 'array' then false else
    not jsonb_path_exists(personal, 'strict $[*] ? (@.type() != "object")')
    and not jsonb_path_exists(personal, '$[*] ? (!exists(@.label) || @.label.type() != "string" || @.label like_regex "^ *$" || !exists(@.value) || @.value.type() != "string" || @.value like_regex "^ *$")')
    and not jsonb_path_exists(personal, '$[*].keyvalue() ? (@.key != "label" && @.key != "value")', '{}'::jsonb, true) end);
--> statement-breakpoint
ALTER TABLE "portfolio"."about" ADD CONSTRAINT "about_principles_shape_check" CHECK (case when principles is null then null when jsonb_typeof(principles) <> 'array' then false else
    not jsonb_path_exists(principles, 'strict $[*] ? (@.type() != "object")')
    and not jsonb_path_exists(principles, '$[*] ? (!exists(@.title) || @.title.type() != "string" || @.title like_regex "^ *$" || !exists(@.copy) || @.copy.type() != "string" || @.copy like_regex "^ *$")')
    and not jsonb_path_exists(principles, '$[*].keyvalue() ? (@.key != "title" && @.key != "copy")', '{}'::jsonb, true) end);
--> statement-breakpoint
ALTER TABLE "portfolio"."about" ADD CONSTRAINT "about_story_items_check" CHECK (not jsonb_path_exists(to_jsonb(story), '$[*] ? (@ == null || @ like_regex "^ *$")'));
--> statement-breakpoint
ALTER TABLE "portfolio"."blog_posts" ADD CONSTRAINT "blog_posts_tags_items_check" CHECK (not jsonb_path_exists(to_jsonb(tags), '$[*] ? (@ == null || @ like_regex "^ *$")'));
--> statement-breakpoint
ALTER TABLE "portfolio"."contact" ADD CONSTRAINT "contact_socials_shape_check" CHECK (case when socials is null then null when jsonb_typeof(socials) <> 'array' then false else
    not jsonb_path_exists(socials, 'strict $[*] ? (@.type() != "object")')
    and not jsonb_path_exists(socials, '$[*] ? (!exists(@.label) || @.label.type() != "string" || @.label like_regex "^ *$" || !exists(@.href) || @.href.type() != "string" || @.href like_regex "^ *$" || !exists(@.icon_key) || @.icon_key.type() != "string" || @.icon_key like_regex "^ *$")')
    and not jsonb_path_exists(socials, '$[*].keyvalue() ? (@.key != "label" && @.key != "href" && @.key != "icon_key")', '{}'::jsonb, true) end);
--> statement-breakpoint
ALTER TABLE "portfolio"."experience" ADD CONSTRAINT "experience_bullets_items_check" CHECK (not jsonb_path_exists(to_jsonb(bullets), '$[*] ? (@ == null || @ like_regex "^ *$")'));
--> statement-breakpoint
ALTER TABLE "portfolio"."work" ADD CONSTRAINT "work_case_study_publication_check" CHECK ((not case_study_published or (case when not (case_study is not null and jsonb_typeof(case_study)='object' and jsonb_typeof(case_study->'problem')='string' and jsonb_typeof(case_study->'solution')='string' and jsonb_typeof(case_study->'architecture')='string' and jsonb_typeof(case_study->'security')='string' and jsonb_typeof(case_study->'tradeoffs')='string' and jsonb_typeof(case_study->'outcome')='string' and jsonb_typeof(case_study->'next_improvement')='string'
    and jsonb_typeof(case_study->'decisions')='array'
    and not jsonb_path_exists(case_study->'decisions', 'strict $[*] ? (@.type() != "object")')
    and not jsonb_path_exists(case_study->'decisions', '$[*] ? (@.title.type() != "string" || @.detail.type() != "string")')) then false else
    btrim(case_study->>'problem')<>'' and btrim(case_study->>'solution')<>'' and btrim(case_study->>'architecture')<>'' and btrim(case_study->>'security')<>'' and btrim(case_study->>'tradeoffs')<>'' and btrim(case_study->>'outcome')<>'' and btrim(case_study->>'next_improvement')<>''
    and jsonb_array_length(case_study->'decisions')>=2
    and not jsonb_path_exists(case_study->'decisions', '$[*] ? (@.title like_regex "^ *$" || @.detail like_regex "^ *$")') end)));
--> statement-breakpoint
ALTER TABLE "portfolio"."work" ADD CONSTRAINT "work_case_study_shape_check" CHECK ((case_study is null or (case_study is not null and jsonb_typeof(case_study)='object' and jsonb_typeof(case_study->'problem')='string' and jsonb_typeof(case_study->'solution')='string' and jsonb_typeof(case_study->'architecture')='string' and jsonb_typeof(case_study->'security')='string' and jsonb_typeof(case_study->'tradeoffs')='string' and jsonb_typeof(case_study->'outcome')='string' and jsonb_typeof(case_study->'next_improvement')='string'
    and jsonb_typeof(case_study->'decisions')='array'
    and not jsonb_path_exists(case_study->'decisions', 'strict $[*] ? (@.type() != "object")')
    and not jsonb_path_exists(case_study->'decisions', '$[*] ? (@.title.type() != "string" || @.detail.type() != "string")'))));
--> statement-breakpoint
ALTER TABLE "portfolio"."work" ADD CONSTRAINT "work_tags_items_check" CHECK (not jsonb_path_exists(to_jsonb(tags), '$[*] ? (@ == null || @ like_regex "^ *$")'));
--> statement-breakpoint
CREATE VIEW "iam"."admin_targets" WITH (security_barrier = true, security_invoker = false) AS (select id from auth.users);
--> statement-breakpoint
CREATE VIEW "iam"."current_products" WITH (security_barrier = true, security_invoker = false) AS (
  select membership.product_key
  from iam.product_memberships membership
  join iam.profiles profile on profile.user_id=membership.user_id
  join iam.products product on product.key=membership.product_key
  where membership.user_id=(select auth.uid())
    and membership.status='active' and membership.valid_from<=now()
    and (membership.expires_at is null or membership.expires_at>now())
    and profile.status='active' and product.status='active'
);
--> statement-breakpoint
CREATE VIEW "iam"."current_capabilities" WITH (security_barrier = true, security_invoker = false) AS (
  select capability.key as capability_key from iam.capabilities capability
  where capability.product_key in (select product_key from iam.current_products)
  and (
    exists(select 1 from iam.product_role_assignments assignment
      join iam.product_memberships membership
        on membership.product_key=assignment.product_key and membership.user_id=assignment.user_id
      join iam.role_capabilities role_capability on role_capability.role_key=assignment.role_key
      where assignment.user_id=(select auth.uid()) and membership.status='active'
        and membership.valid_from<=now()
        and (membership.expires_at is null or membership.expires_at>now())
        and (assignment.expires_at is null or assignment.expires_at>now())
        and role_capability.capability_key=capability.key)
    or exists(select 1 from iam.workforce_role_assignments assignment
      join iam.workforce_memberships membership
        on membership.workforce_id=assignment.workforce_id and membership.user_id=assignment.user_id
      join iam.workforces workforce on workforce.id=assignment.workforce_id
      join iam.role_capabilities role_capability on role_capability.role_key=assignment.role_key
      where assignment.user_id=(select auth.uid()) and membership.status='active' and workforce.status='active'
        and (membership.expires_at is null or membership.expires_at>now())
        and (assignment.expires_at is null or assignment.expires_at>now())
        and role_capability.capability_key=capability.key)
  )
);
--> statement-breakpoint
CREATE VIEW "iam"."current_game_sessions" WITH (security_barrier = true, security_invoker = false) AS (
  select participant.session_id from studio.game_session_participants participant
  where participant.user_id=(select auth.uid()) and participant.left_at is null
    and exists(select 1 from iam.current_capabilities where capability_key='studio.games.read')
);
--> statement-breakpoint
CREATE POLICY "product_memberships_provision_read_self" ON "iam"."product_memberships" AS PERMISSIVE FOR SELECT TO "jg_admin", "jg_auth", "jg_studio" USING (user_id = (select auth.uid()));
--> statement-breakpoint
CREATE POLICY "product_memberships_provision_auth" ON "iam"."product_memberships" AS PERMISSIVE FOR INSERT TO "jg_admin", "jg_auth", "jg_studio" WITH CHECK (user_id = (select auth.uid()) and product_key = 'auth');
--> statement-breakpoint
CREATE POLICY "profiles_provision_read_self" ON "iam"."profiles" AS PERMISSIVE FOR SELECT TO "jg_admin", "jg_auth", "jg_studio" USING (user_id = (select auth.uid()));
--> statement-breakpoint
CREATE POLICY "profiles_provision_self" ON "iam"."profiles" AS PERMISSIVE FOR INSERT TO "jg_admin", "jg_auth", "jg_studio" WITH CHECK (user_id = (select auth.uid()));
--> statement-breakpoint
ALTER POLICY "access_audit_events_transaction_insert" ON "iam"."access_audit_events" TO jg_admin WITH CHECK (product_key='admin' and actor_user_id=(select auth.uid()) and target_user_id <> (select auth.uid()) and source='admin_web' and ((select exists(select 1 from iam.current_capabilities where capability_key='admin.users.create')) or (select exists(select 1 from iam.current_capabilities where capability_key='admin.users.update')) or (select exists(select 1 from iam.current_capabilities where capability_key='admin.users.delete'))));
--> statement-breakpoint
ALTER POLICY "policy_acceptances_select_self_or_access_reader" ON "iam"."policy_acceptances" TO authenticated USING (((user_id = ( SELECT auth.uid() AS uid)) OR ( SELECT exists(select 1 from iam.current_capabilities where capability_key='admin.access.read'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "product_memberships_transaction_select" ON "iam"."product_memberships" TO jg_admin USING (product_key in ('admin','portfolio') and user_id <> (select auth.uid()) and ((select exists(select 1 from iam.current_capabilities where capability_key='admin.users.create')) or (select exists(select 1 from iam.current_capabilities where capability_key='admin.users.update')) or (select exists(select 1 from iam.current_capabilities where capability_key='admin.users.delete'))));
--> statement-breakpoint
ALTER POLICY "product_memberships_transaction_insert" ON "iam"."product_memberships" TO jg_admin WITH CHECK (product_key in ('admin','portfolio') and user_id <> (select auth.uid()) and ((select exists(select 1 from iam.current_capabilities where capability_key='admin.users.create')) or (select exists(select 1 from iam.current_capabilities where capability_key='admin.users.update')) or (select exists(select 1 from iam.current_capabilities where capability_key='admin.users.delete'))));
--> statement-breakpoint
ALTER POLICY "product_memberships_transaction_update" ON "iam"."product_memberships" TO jg_admin USING (product_key in ('admin','portfolio') and user_id <> (select auth.uid()) and ((select exists(select 1 from iam.current_capabilities where capability_key='admin.users.create')) or (select exists(select 1 from iam.current_capabilities where capability_key='admin.users.update')) or (select exists(select 1 from iam.current_capabilities where capability_key='admin.users.delete')))) WITH CHECK (product_key in ('admin','portfolio') and user_id <> (select auth.uid()) and ((select exists(select 1 from iam.current_capabilities where capability_key='admin.users.create')) or (select exists(select 1 from iam.current_capabilities where capability_key='admin.users.update')) or (select exists(select 1 from iam.current_capabilities where capability_key='admin.users.delete'))));
--> statement-breakpoint
ALTER POLICY "product_memberships_backend_select" ON "iam"."product_memberships" TO jg_admin USING ((select exists(select 1 from iam.current_capabilities where capability_key='admin.users.read'::text)));
--> statement-breakpoint
ALTER POLICY "product_memberships_select_self_or_access_reader" ON "iam"."product_memberships" TO authenticated USING (((user_id = ( SELECT auth.uid() AS uid)) OR ( SELECT exists(select 1 from iam.current_capabilities where capability_key='admin.access.read'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "product_role_assignments_transaction_select" ON "iam"."product_role_assignments" TO jg_admin USING (product_key='admin' and user_id <> (select auth.uid()) and ((select exists(select 1 from iam.current_capabilities where capability_key='admin.users.create')) or (select exists(select 1 from iam.current_capabilities where capability_key='admin.users.update')) or (select exists(select 1 from iam.current_capabilities where capability_key='admin.users.delete'))));
--> statement-breakpoint
ALTER POLICY "product_role_assignments_transaction_insert" ON "iam"."product_role_assignments" TO jg_admin WITH CHECK (product_key='admin' and user_id <> (select auth.uid()) and ((select exists(select 1 from iam.current_capabilities where capability_key='admin.users.create')) or (select exists(select 1 from iam.current_capabilities where capability_key='admin.users.update')) or (select exists(select 1 from iam.current_capabilities where capability_key='admin.users.delete'))));
--> statement-breakpoint
ALTER POLICY "product_role_assignments_transaction_delete" ON "iam"."product_role_assignments" TO jg_admin USING (product_key='admin' and user_id <> (select auth.uid()) and ((select exists(select 1 from iam.current_capabilities where capability_key='admin.users.create')) or (select exists(select 1 from iam.current_capabilities where capability_key='admin.users.update')) or (select exists(select 1 from iam.current_capabilities where capability_key='admin.users.delete'))));
--> statement-breakpoint
ALTER POLICY "product_role_assignments_backend_select" ON "iam"."product_role_assignments" TO jg_admin USING ((select exists(select 1 from iam.current_capabilities where capability_key='admin.users.read'::text)));
--> statement-breakpoint
ALTER POLICY "product_role_assignments_select_self_or_access_reader" ON "iam"."product_role_assignments" TO authenticated USING (((user_id = ( SELECT auth.uid() AS uid)) OR ( SELECT exists(select 1 from iam.current_capabilities where capability_key='admin.access.read'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "profiles_backend_select" ON "iam"."profiles" TO jg_admin USING ((select exists(select 1 from iam.current_capabilities where capability_key='admin.users.read'::text)));
--> statement-breakpoint
ALTER POLICY "profiles_select_self_or_user_reader" ON "iam"."profiles" TO authenticated USING (((user_id = ( SELECT auth.uid() AS uid)) OR ( SELECT exists(select 1 from iam.current_capabilities where capability_key='admin.users.read'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "workforce_memberships_select_self_or_access_reader" ON "iam"."workforce_memberships" TO authenticated USING (((user_id = ( SELECT auth.uid() AS uid)) OR ( SELECT exists(select 1 from iam.current_capabilities where capability_key='admin.access.read'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "workforce_role_assignments_select_self_or_access_reader" ON "iam"."workforce_role_assignments" TO authenticated USING (((user_id = ( SELECT auth.uid() AS uid)) OR ( SELECT exists(select 1 from iam.current_capabilities where capability_key='admin.access.read'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "workforces_select_members_or_access_reader" ON "iam"."workforces" TO authenticated USING (((EXISTS ( SELECT 1
   FROM iam.workforce_memberships membership
  WHERE ((membership.workforce_id = workforces.id) AND (membership.user_id = ( SELECT auth.uid() AS uid)) AND (membership.status = 'active'::text)))) OR ( SELECT exists(select 1 from iam.current_capabilities where capability_key='admin.access.read'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "Admin content create" ON "portfolio"."about" TO authenticated WITH CHECK (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.create'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content delete" ON "portfolio"."about" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.delete'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content read" ON "portfolio"."about" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.read'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content update" ON "portfolio"."about" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text) AS has_capability)) WITH CHECK (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin blog create" ON "portfolio"."blog_posts" TO authenticated WITH CHECK (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.create'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin blog delete" ON "portfolio"."blog_posts" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.delete'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin blog read" ON "portfolio"."blog_posts" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.read'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin blog update" ON "portfolio"."blog_posts" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text) AS has_capability)) WITH CHECK (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content create" ON "portfolio"."certificates" TO authenticated WITH CHECK (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.create'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content delete" ON "portfolio"."certificates" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.delete'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content read" ON "portfolio"."certificates" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.read'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content update" ON "portfolio"."certificates" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text) AS has_capability)) WITH CHECK (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content create" ON "portfolio"."contact" TO authenticated WITH CHECK (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.create'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content delete" ON "portfolio"."contact" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.delete'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content read" ON "portfolio"."contact" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.read'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content update" ON "portfolio"."contact" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text) AS has_capability)) WITH CHECK (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content create" ON "portfolio"."education" TO authenticated WITH CHECK (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.create'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content delete" ON "portfolio"."education" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.delete'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content read" ON "portfolio"."education" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.read'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content update" ON "portfolio"."education" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text) AS has_capability)) WITH CHECK (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content create" ON "portfolio"."experience" TO authenticated WITH CHECK (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.create'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content delete" ON "portfolio"."experience" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.delete'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content read" ON "portfolio"."experience" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.read'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content update" ON "portfolio"."experience" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text) AS has_capability)) WITH CHECK (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content create" ON "portfolio"."hero" TO authenticated WITH CHECK (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.create'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content delete" ON "portfolio"."hero" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.delete'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content read" ON "portfolio"."hero" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.read'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content update" ON "portfolio"."hero" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text) AS has_capability)) WITH CHECK (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin LinkedIn create" ON "portfolio"."linkedin_posts" TO authenticated WITH CHECK (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.create'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin LinkedIn read" ON "portfolio"."linkedin_posts" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.read'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin LinkedIn update" ON "portfolio"."linkedin_posts" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text) AS has_capability)) WITH CHECK (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "nav_items_backend_select" ON "portfolio"."nav_items" TO jg_admin USING ((select exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text)));
--> statement-breakpoint
ALTER POLICY "nav_items_backend_insert" ON "portfolio"."nav_items" TO jg_admin WITH CHECK ((select exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text)));
--> statement-breakpoint
ALTER POLICY "nav_items_backend_update" ON "portfolio"."nav_items" TO jg_admin USING ((select exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text))) WITH CHECK ((select exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text)));
--> statement-breakpoint
ALTER POLICY "Admin content create" ON "portfolio"."nav_items" TO authenticated WITH CHECK (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.create'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content delete" ON "portfolio"."nav_items" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.delete'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content read" ON "portfolio"."nav_items" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.read'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content update" ON "portfolio"."nav_items" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text) AS has_capability)) WITH CHECK (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "section_content_backend_select" ON "portfolio"."section_content" TO jg_admin USING ((select exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text)));
--> statement-breakpoint
ALTER POLICY "section_content_backend_insert" ON "portfolio"."section_content" TO jg_admin WITH CHECK ((select exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text)));
--> statement-breakpoint
ALTER POLICY "section_content_backend_update" ON "portfolio"."section_content" TO jg_admin USING ((select exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text))) WITH CHECK ((select exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text)));
--> statement-breakpoint
ALTER POLICY "Admin content create" ON "portfolio"."section_content" TO authenticated WITH CHECK (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.create'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content delete" ON "portfolio"."section_content" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.delete'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content read" ON "portfolio"."section_content" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.read'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content update" ON "portfolio"."section_content" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text) AS has_capability)) WITH CHECK (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content create" ON "portfolio"."skill_categories" TO authenticated WITH CHECK (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.create'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content delete" ON "portfolio"."skill_categories" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.delete'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content read" ON "portfolio"."skill_categories" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.read'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content update" ON "portfolio"."skill_categories" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text) AS has_capability)) WITH CHECK (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content create" ON "portfolio"."skills" TO authenticated WITH CHECK (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.create'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content delete" ON "portfolio"."skills" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.delete'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content read" ON "portfolio"."skills" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.read'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content update" ON "portfolio"."skills" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text) AS has_capability)) WITH CHECK (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content create" ON "portfolio"."work" TO authenticated WITH CHECK (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.create'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content delete" ON "portfolio"."work" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.delete'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content read" ON "portfolio"."work" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.read'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "Admin content update" ON "portfolio"."work" TO authenticated USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text) AS has_capability)) WITH CHECK (( SELECT exists(select 1 from iam.current_capabilities where capability_key='portfolio.content.update'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "file_entries_delete_owned" ON "studio"."file_entries" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.files.delete'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "file_entries_insert_owned" ON "studio"."file_entries" TO authenticated,jg_studio WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.files.create'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "file_entries_select_owned" ON "studio"."file_entries" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.files.read'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "file_entries_update_owned" ON "studio"."file_entries" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.files.update'::text) AS has_capability))) WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.files.update'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "file_type_categories_select_members" ON "studio"."file_type_categories" TO authenticated,jg_studio USING (( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.files.read'::text) AS has_capability));
--> statement-breakpoint
ALTER POLICY "finance_create_owned" ON "studio"."finance_accounts" TO authenticated,jg_studio WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.finance.create'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "finance_delete_owned" ON "studio"."finance_accounts" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.finance.delete'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "finance_read_owned" ON "studio"."finance_accounts" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.finance.read'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "finance_update_owned" ON "studio"."finance_accounts" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.finance.update'::text) AS has_capability))) WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.finance.update'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "finance_create_owned" ON "studio"."finance_budgets" TO authenticated,jg_studio WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.finance.create'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "finance_delete_owned" ON "studio"."finance_budgets" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.finance.delete'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "finance_read_owned" ON "studio"."finance_budgets" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.finance.read'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "finance_update_owned" ON "studio"."finance_budgets" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.finance.update'::text) AS has_capability))) WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.finance.update'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "finance_create_owned" ON "studio"."finance_categories" TO authenticated,jg_studio WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.finance.create'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "finance_delete_owned" ON "studio"."finance_categories" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.finance.delete'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "finance_read_owned" ON "studio"."finance_categories" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.finance.read'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "finance_update_owned" ON "studio"."finance_categories" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.finance.update'::text) AS has_capability))) WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.finance.update'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "finance_create_owned" ON "studio"."finance_settings" TO authenticated,jg_studio WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.finance.create'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "finance_read_owned" ON "studio"."finance_settings" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.finance.read'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "finance_update_owned" ON "studio"."finance_settings" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.finance.update'::text) AS has_capability))) WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.finance.update'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "finance_create_owned" ON "studio"."finance_transactions" TO authenticated,jg_studio WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.finance.create'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "finance_delete_owned" ON "studio"."finance_transactions" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.finance.delete'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "finance_read_owned" ON "studio"."finance_transactions" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.finance.read'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "finance_update_owned" ON "studio"."finance_transactions" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.finance.update'::text) AS has_capability))) WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.finance.update'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "game_session_moves_transaction_select" ON "studio"."game_session_moves" TO jg_studio USING ((select exists(select 1 from iam.current_capabilities where capability_key='studio.games.play')));
--> statement-breakpoint
ALTER POLICY "game_session_moves_transaction_insert" ON "studio"."game_session_moves" TO jg_studio WITH CHECK ((select exists(select 1 from iam.current_capabilities where capability_key='studio.games.play')));
--> statement-breakpoint
ALTER POLICY "game_session_moves_backend_select" ON "studio"."game_session_moves" TO jg_studio USING ((select exists(select 1 from iam.current_capabilities where capability_key='studio.games.read'::text)));
--> statement-breakpoint
ALTER POLICY "game_moves_select_participant" ON "studio"."game_session_moves" TO authenticated USING ((( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.games.read'::text) AS has_capability) AND ( SELECT exists(select 1 from iam.current_game_sessions where session_id=game_session_moves.session_id) AS is_active_game_participant)));
--> statement-breakpoint
ALTER POLICY "game_session_participants_transaction_select" ON "studio"."game_session_participants" TO jg_studio USING ((select exists(select 1 from iam.current_capabilities where capability_key='studio.games.play')));
--> statement-breakpoint
ALTER POLICY "game_session_participants_backend_select" ON "studio"."game_session_participants" TO jg_studio USING ((select exists(select 1 from iam.current_capabilities where capability_key='studio.games.read'::text)));
--> statement-breakpoint
ALTER POLICY "game_session_participants_backend_insert" ON "studio"."game_session_participants" TO jg_studio WITH CHECK ((select exists(select 1 from iam.current_capabilities where capability_key='studio.games.play'::text)));
--> statement-breakpoint
ALTER POLICY "game_session_participants_backend_update" ON "studio"."game_session_participants" TO jg_studio USING ((select exists(select 1 from iam.current_capabilities where capability_key='studio.games.play'::text))) WITH CHECK ((select exists(select 1 from iam.current_capabilities where capability_key='studio.games.play'::text)));
--> statement-breakpoint
ALTER POLICY "game_session_participants_backend_delete" ON "studio"."game_session_participants" TO jg_studio USING ((select exists(select 1 from iam.current_capabilities where capability_key='studio.games.play'::text)));
--> statement-breakpoint
ALTER POLICY "game_participants_select_joined_session" ON "studio"."game_session_participants" TO authenticated USING ((( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.games.read'::text) AS has_capability) AND ( SELECT exists(select 1 from iam.current_game_sessions where session_id=game_session_participants.session_id) AS is_active_game_participant)));
--> statement-breakpoint
ALTER POLICY "game_session_results_transaction_select" ON "studio"."game_session_results" TO jg_studio USING ((select exists(select 1 from iam.current_capabilities where capability_key='studio.games.play')));
--> statement-breakpoint
ALTER POLICY "game_session_results_transaction_insert" ON "studio"."game_session_results" TO jg_studio WITH CHECK ((select exists(select 1 from iam.current_capabilities where capability_key='studio.games.play')));
--> statement-breakpoint
ALTER POLICY "game_session_results_transaction_update" ON "studio"."game_session_results" TO jg_studio USING ((select exists(select 1 from iam.current_capabilities where capability_key='studio.games.play'))) WITH CHECK ((select exists(select 1 from iam.current_capabilities where capability_key='studio.games.play')));
--> statement-breakpoint
ALTER POLICY "game_session_results_backend_select" ON "studio"."game_session_results" TO jg_studio USING ((select exists(select 1 from iam.current_capabilities where capability_key='studio.games.read'::text)));
--> statement-breakpoint
ALTER POLICY "game_results_select_participant" ON "studio"."game_session_results" TO authenticated USING ((( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.games.read'::text) AS has_capability) AND ( SELECT exists(select 1 from iam.current_game_sessions where session_id=game_session_results.session_id) AS is_active_game_participant)));
--> statement-breakpoint
ALTER POLICY "game_sessions_transaction_select" ON "studio"."game_sessions" TO jg_studio USING ((select exists(select 1 from iam.current_capabilities where capability_key='studio.games.play')));
--> statement-breakpoint
ALTER POLICY "game_sessions_backend_select" ON "studio"."game_sessions" TO jg_studio USING ((select exists(select 1 from iam.current_capabilities where capability_key='studio.games.read'::text)));
--> statement-breakpoint
ALTER POLICY "game_sessions_backend_insert" ON "studio"."game_sessions" TO jg_studio WITH CHECK ((select exists(select 1 from iam.current_capabilities where capability_key='studio.games.play'::text)));
--> statement-breakpoint
ALTER POLICY "game_sessions_backend_update" ON "studio"."game_sessions" TO jg_studio USING ((select exists(select 1 from iam.current_capabilities where capability_key='studio.games.play'::text))) WITH CHECK ((select exists(select 1 from iam.current_capabilities where capability_key='studio.games.play'::text)));
--> statement-breakpoint
ALTER POLICY "game_sessions_backend_delete" ON "studio"."game_sessions" TO jg_studio USING ((select exists(select 1 from iam.current_capabilities where capability_key='studio.games.play'::text)));
--> statement-breakpoint
ALTER POLICY "game_sessions_select_accessible" ON "studio"."game_sessions" TO authenticated USING ((( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.games.read'::text) AS has_capability) AND ((created_by = ( SELECT auth.uid() AS uid)) OR (status = 'waiting'::studio.game_session_status) OR ( SELECT exists(select 1 from iam.current_game_sessions where session_id=game_sessions.id) AS is_active_game_participant))));
--> statement-breakpoint
ALTER POLICY "scratchpad_child_delete_owned" ON "studio"."scratchpad_attachments" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND (( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.update'::text) AS has_capability) OR ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.delete'::text) AS has_capability))));
--> statement-breakpoint
ALTER POLICY "scratchpad_child_insert_owned" ON "studio"."scratchpad_attachments" TO authenticated,jg_studio WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND (( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.create'::text) AS has_capability) OR ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.update'::text) AS has_capability))));
--> statement-breakpoint
ALTER POLICY "scratchpad_read_owned" ON "studio"."scratchpad_attachments" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.read'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "scratchpad_update_owned" ON "studio"."scratchpad_attachments" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.update'::text) AS has_capability))) WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.update'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "scratchpad_create_owned" ON "studio"."scratchpad_boards" TO authenticated,jg_studio WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.create'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "scratchpad_delete_owned" ON "studio"."scratchpad_boards" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.delete'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "scratchpad_read_owned" ON "studio"."scratchpad_boards" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.read'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "scratchpad_update_owned" ON "studio"."scratchpad_boards" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.update'::text) AS has_capability))) WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.update'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "scratchpad_tag_delete_owned" ON "studio"."scratchpad_card_tags" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND (( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.update'::text) AS has_capability) OR ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.delete'::text) AS has_capability))));
--> statement-breakpoint
ALTER POLICY "scratchpad_tag_insert_owned" ON "studio"."scratchpad_card_tags" TO authenticated,jg_studio WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND (( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.create'::text) AS has_capability) OR ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.update'::text) AS has_capability))));
--> statement-breakpoint
ALTER POLICY "scratchpad_tag_read_owned" ON "studio"."scratchpad_card_tags" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.read'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "scratchpad_delete_owned" ON "studio"."scratchpad_entries" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.delete'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "scratchpad_insert_owned" ON "studio"."scratchpad_entries" TO authenticated,jg_studio WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.create'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "scratchpad_select_owned" ON "studio"."scratchpad_entries" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.read'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "scratchpad_update_owned" ON "studio"."scratchpad_entries" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.update'::text) AS has_capability))) WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.update'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "scratchpad_child_delete_owned" ON "studio"."scratchpad_links" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND (( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.update'::text) AS has_capability) OR ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.delete'::text) AS has_capability))));
--> statement-breakpoint
ALTER POLICY "scratchpad_child_insert_owned" ON "studio"."scratchpad_links" TO authenticated,jg_studio WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND (( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.create'::text) AS has_capability) OR ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.update'::text) AS has_capability))));
--> statement-breakpoint
ALTER POLICY "scratchpad_read_owned" ON "studio"."scratchpad_links" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.read'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "scratchpad_update_owned" ON "studio"."scratchpad_links" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.update'::text) AS has_capability))) WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.update'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "scratchpad_create_owned" ON "studio"."scratchpad_statuses" TO authenticated,jg_studio WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.create'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "scratchpad_delete_owned" ON "studio"."scratchpad_statuses" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.delete'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "scratchpad_read_owned" ON "studio"."scratchpad_statuses" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.read'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "scratchpad_update_owned" ON "studio"."scratchpad_statuses" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.update'::text) AS has_capability))) WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.update'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "scratchpad_create_owned" ON "studio"."scratchpad_tags" TO authenticated,jg_studio WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.create'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "scratchpad_delete_owned" ON "studio"."scratchpad_tags" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.delete'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "scratchpad_read_owned" ON "studio"."scratchpad_tags" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.read'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "scratchpad_update_owned" ON "studio"."scratchpad_tags" TO authenticated,jg_studio USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.update'::text) AS has_capability))) WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.update'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "tool_favorites_delete_owned" ON "studio"."tool_favorites" TO authenticated USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.tools.delete'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "tool_favorites_insert_owned" ON "studio"."tool_favorites" TO authenticated WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.tools.create'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "tool_favorites_select_owned" ON "studio"."tool_favorites" TO authenticated USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.tools.read'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "tool_history_delete_owned" ON "studio"."tool_history" TO authenticated USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.tools.delete'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "tool_history_insert_owned" ON "studio"."tool_history" TO authenticated WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.tools.create'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "tool_history_select_owned" ON "studio"."tool_history" TO authenticated USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.tools.read'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "tool_history_update_owned" ON "studio"."tool_history" TO authenticated USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.tools.update'::text) AS has_capability))) WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.tools.update'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "typing_results_insert_owned" ON "studio"."typing_test_results" TO authenticated WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.typing.create'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "typing_results_select_owned" ON "studio"."typing_test_results" TO authenticated USING (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.typing.read'::text) AS has_capability)));
--> statement-breakpoint
ALTER POLICY "preferences_create_owned" ON "studio"."workspace_preferences" TO authenticated WITH CHECK (((user_id = auth.uid()) AND exists(select 1 from iam.current_capabilities where capability_key = (('studio.'::text || surface) || '.create'::text))));
--> statement-breakpoint
ALTER POLICY "preferences_read_owned" ON "studio"."workspace_preferences" TO authenticated USING (((user_id = auth.uid()) AND exists(select 1 from iam.current_capabilities where capability_key = (('studio.'::text || surface) || '.read'::text))));
--> statement-breakpoint
ALTER POLICY "preferences_update_owned" ON "studio"."workspace_preferences" TO authenticated USING (((user_id = auth.uid()) AND exists(select 1 from iam.current_capabilities where capability_key = (('studio.'::text || surface) || '.update'::text)))) WITH CHECK (((user_id = auth.uid()) AND exists(select 1 from iam.current_capabilities where capability_key = (('studio.'::text || surface) || '.update'::text))));
--> statement-breakpoint
REVOKE ALL ON iam.current_products, iam.current_capabilities, iam.current_game_sessions FROM PUBLIC, anon;
--> statement-breakpoint
GRANT SELECT ON iam.current_products, iam.current_capabilities, iam.current_game_sessions TO authenticated, service_role, jg_admin, jg_auth, jg_studio;
--> statement-breakpoint
REVOKE ALL ON iam.admin_targets FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT SELECT ON iam.admin_targets TO jg_admin, service_role;
--> statement-breakpoint
GRANT UPDATE (updated_at) ON iam.profiles TO authenticated;
--> statement-breakpoint
-- Narrow default-only provisioning for verified application identities.
GRANT INSERT (user_id) ON iam.profiles TO jg_admin, jg_auth, jg_studio;
--> statement-breakpoint
GRANT INSERT (product_key, user_id) ON iam.product_memberships TO jg_admin, jg_auth, jg_studio;
--> statement-breakpoint
-- Server writes continue to use the existing authenticated ownership/capability RLS.
-- Explicit grants survive the later browser-role write revocation.
GRANT INSERT, UPDATE, DELETE ON studio.file_entries,
  studio.finance_accounts, studio.finance_categories, studio.finance_budgets,
  studio.finance_transactions, studio.finance_settings,
  studio.scratchpad_boards, studio.scratchpad_statuses,
  studio.scratchpad_entries, studio.scratchpad_tags,
  studio.scratchpad_card_tags, studio.scratchpad_links, studio.scratchpad_attachments
TO jg_studio;

--> statement-breakpoint
GRANT USAGE ON SCHEMA iam TO jg_auth;
--> statement-breakpoint
GRANT SELECT (user_id) ON iam.profiles TO jg_auth, jg_studio;
--> statement-breakpoint
GRANT SELECT (user_id,product_key) ON iam.product_memberships TO jg_auth, jg_studio;
--> statement-breakpoint
GRANT SELECT ON studio.file_entries, studio.file_type_categories,
 studio.finance_accounts, studio.finance_categories, studio.finance_budgets,
 studio.finance_transactions, studio.finance_settings,
 studio.scratchpad_boards, studio.scratchpad_statuses, studio.scratchpad_entries,
 studio.scratchpad_tags, studio.scratchpad_card_tags, studio.scratchpad_links,
 studio.scratchpad_attachments TO jg_studio;
--> statement-breakpoint
-- Compatibility only while the deployed soft-delete trigger still calls this predicate.
GRANT USAGE ON SCHEMA iam_private TO jg_studio;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION iam_private.has_capability(text) TO jg_studio;

--> statement-breakpoint
GRANT USAGE ON SCHEMA auth TO jg_admin, jg_auth, jg_studio;
--> statement-breakpoint
REVOKE DELETE ON studio.finance_settings FROM jg_studio;

--> statement-breakpoint
-- Storage remains provider-owned; policy predicates use the Drizzle permission view.
-- The conditional supports disposable application-only test databases without Storage.
DO $migration$
BEGIN
 IF to_regclass('storage.objects') IS NOT NULL THEN
  ALTER POLICY "Admin delete portfolio assets" ON storage.objects USING (((bucket_id = 'portfolio-assets'::text) AND ( SELECT EXISTS (SELECT 1 FROM iam.current_capabilities WHERE capability_key='portfolio.content.delete'::text) AS has_capability)));
  ALTER POLICY "Admin insert portfolio assets" ON storage.objects WITH CHECK (((bucket_id = 'portfolio-assets'::text) AND ( SELECT EXISTS (SELECT 1 FROM iam.current_capabilities WHERE capability_key='portfolio.content.create'::text) AS has_capability)));
  ALTER POLICY "Admin update portfolio assets" ON storage.objects USING (((bucket_id = 'portfolio-assets'::text) AND ( SELECT EXISTS (SELECT 1 FROM iam.current_capabilities WHERE capability_key='portfolio.content.update'::text) AS has_capability))) WITH CHECK (((bucket_id = 'portfolio-assets'::text) AND ( SELECT EXISTS (SELECT 1 FROM iam.current_capabilities WHERE capability_key='portfolio.content.update'::text) AS has_capability)));
  ALTER POLICY "Members can delete own Studio files" ON storage.objects USING (((bucket_id = 'studio-files'::text) AND ((storage.foldername(name))[1] = ( SELECT (auth.uid())::text AS uid)) AND ( SELECT EXISTS (SELECT 1 FROM iam.current_capabilities WHERE capability_key='studio.files.delete'::text) AS has_capability)));
  ALTER POLICY "Members can read own Studio files" ON storage.objects USING (((bucket_id = 'studio-files'::text) AND ((storage.foldername(name))[1] = ( SELECT (auth.uid())::text AS uid)) AND ( SELECT EXISTS (SELECT 1 FROM iam.current_capabilities WHERE capability_key='studio.files.read'::text) AS has_capability)));
  ALTER POLICY "Members can update own Studio files" ON storage.objects USING (((bucket_id = 'studio-files'::text) AND ((storage.foldername(name))[1] = ( SELECT (auth.uid())::text AS uid)) AND ( SELECT EXISTS (SELECT 1 FROM iam.current_capabilities WHERE capability_key='studio.files.update'::text) AS has_capability))) WITH CHECK (((bucket_id = 'studio-files'::text) AND ((storage.foldername(name))[1] = ( SELECT (auth.uid())::text AS uid)) AND ( SELECT EXISTS (SELECT 1 FROM iam.current_capabilities WHERE capability_key='studio.files.update'::text) AS has_capability)));
  ALTER POLICY "Members can upload own Studio files" ON storage.objects WITH CHECK (((bucket_id = 'studio-files'::text) AND ((storage.foldername(name))[1] = ( SELECT (auth.uid())::text AS uid)) AND ( SELECT EXISTS (SELECT 1 FROM iam.current_capabilities WHERE capability_key='studio.files.create'::text) AS has_capability)));
 END IF;
END;
$migration$;

