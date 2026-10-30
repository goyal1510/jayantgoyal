-- Generated from maintained Drizzle tables. Review SQL and append required security DDL.
BEGIN;
CREATE POLICY "product_memberships_backend_select" ON "iam"."product_memberships" AS PERMISSIVE FOR SELECT TO "jg_admin" USING ((select iam.has_capability('admin.users.read'::text)));
CREATE POLICY "product_role_assignments_backend_select" ON "iam"."product_role_assignments" AS PERMISSIVE FOR SELECT TO "jg_admin" USING ((select iam.has_capability('admin.users.read'::text)));
CREATE POLICY "profiles_backend_select" ON "iam"."profiles" AS PERMISSIVE FOR SELECT TO "jg_admin" USING ((select iam.has_capability('admin.users.read'::text)));
CREATE POLICY "nav_items_backend_select" ON "portfolio"."nav_items" AS PERMISSIVE FOR SELECT TO "jg_admin" USING ((select iam.has_capability('portfolio.content.update'::text)));
CREATE POLICY "nav_items_backend_insert" ON "portfolio"."nav_items" AS PERMISSIVE FOR INSERT TO "jg_admin" WITH CHECK ((select iam.has_capability('portfolio.content.update'::text)));
CREATE POLICY "nav_items_backend_update" ON "portfolio"."nav_items" AS PERMISSIVE FOR UPDATE TO "jg_admin" USING ((select iam.has_capability('portfolio.content.update'::text))) WITH CHECK ((select iam.has_capability('portfolio.content.update'::text)));
CREATE POLICY "section_content_backend_select" ON "portfolio"."section_content" AS PERMISSIVE FOR SELECT TO "jg_admin" USING ((select iam.has_capability('portfolio.content.update'::text)));
CREATE POLICY "section_content_backend_insert" ON "portfolio"."section_content" AS PERMISSIVE FOR INSERT TO "jg_admin" WITH CHECK ((select iam.has_capability('portfolio.content.update'::text)));
CREATE POLICY "section_content_backend_update" ON "portfolio"."section_content" AS PERMISSIVE FOR UPDATE TO "jg_admin" USING ((select iam.has_capability('portfolio.content.update'::text))) WITH CHECK ((select iam.has_capability('portfolio.content.update'::text)));
CREATE POLICY "game_session_moves_backend_select" ON "studio"."game_session_moves" AS PERMISSIVE FOR SELECT TO "jg_studio" USING ((select iam.has_capability('studio.games.read'::text)));
CREATE POLICY "game_session_participants_backend_select" ON "studio"."game_session_participants" AS PERMISSIVE FOR SELECT TO "jg_studio" USING ((select iam.has_capability('studio.games.read'::text)));
CREATE POLICY "game_session_participants_backend_insert" ON "studio"."game_session_participants" AS PERMISSIVE FOR INSERT TO "jg_studio" WITH CHECK ((select iam.has_capability('studio.games.play'::text)));
CREATE POLICY "game_session_participants_backend_update" ON "studio"."game_session_participants" AS PERMISSIVE FOR UPDATE TO "jg_studio" USING ((select iam.has_capability('studio.games.play'::text))) WITH CHECK ((select iam.has_capability('studio.games.play'::text)));
CREATE POLICY "game_session_participants_backend_delete" ON "studio"."game_session_participants" AS PERMISSIVE FOR DELETE TO "jg_studio" USING ((select iam.has_capability('studio.games.play'::text)));
CREATE POLICY "game_session_results_backend_select" ON "studio"."game_session_results" AS PERMISSIVE FOR SELECT TO "jg_studio" USING ((select iam.has_capability('studio.games.read'::text)));
CREATE POLICY "game_sessions_backend_select" ON "studio"."game_sessions" AS PERMISSIVE FOR SELECT TO "jg_studio" USING ((select iam.has_capability('studio.games.read'::text)));
CREATE POLICY "game_sessions_backend_insert" ON "studio"."game_sessions" AS PERMISSIVE FOR INSERT TO "jg_studio" WITH CHECK ((select iam.has_capability('studio.games.play'::text)));
CREATE POLICY "game_sessions_backend_update" ON "studio"."game_sessions" AS PERMISSIVE FOR UPDATE TO "jg_studio" USING ((select iam.has_capability('studio.games.play'::text))) WITH CHECK ((select iam.has_capability('studio.games.play'::text)));
CREATE POLICY "game_sessions_backend_delete" ON "studio"."game_sessions" AS PERMISSIVE FOR DELETE TO "jg_studio" USING ((select iam.has_capability('studio.games.play'::text)));
-- Trusted backend logins get only these operations, under capability-gated RLS.
-- Neither authenticated nor anon gains these server-only privileges.
GRANT USAGE ON SCHEMA extensions TO jg_studio, jg_admin;
GRANT EXECUTE ON FUNCTION extensions.gen_random_bytes(integer) TO jg_studio, jg_admin;
GRANT USAGE ON SCHEMA iam, studio, foundation TO jg_studio;
GRANT USAGE ON SCHEMA iam, portfolio, foundation TO jg_admin;
GRANT EXECUTE ON FUNCTION iam.has_capability(text) TO jg_studio, jg_admin;
GRANT EXECUTE ON FUNCTION foundation.uuid_v7() TO jg_studio, jg_admin;
GRANT USAGE ON TYPE studio.game_session_status TO jg_studio;
GRANT SELECT, INSERT, UPDATE, DELETE ON studio.game_sessions, studio.game_session_participants TO jg_studio;
GRANT SELECT ON studio.game_session_moves, studio.game_session_results TO jg_studio;
GRANT SELECT ON iam.profiles, iam.product_memberships, iam.product_role_assignments TO jg_admin;
GRANT SELECT, INSERT, UPDATE ON portfolio.section_content, portfolio.nav_items TO jg_admin;
GRANT EXECUTE ON FUNCTION portfolio.save_section_presentation(text,jsonb,jsonb) TO jg_admin;
GRANT EXECUTE ON FUNCTION iam.set_admin_access(uuid,uuid,text), iam.revoke_admin_access(uuid,uuid) TO jg_admin;
GRANT EXECUTE ON FUNCTION studio.record_game_action(uuid,uuid,uuid,integer,jsonb,jsonb,uuid,uuid,studio.game_session_status,timestamptz,text,uuid,jsonb) TO jg_studio;

COMMIT;
