CREATE POLICY "access_audit_events_transaction_insert" ON "iam"."access_audit_events" AS PERMISSIVE FOR INSERT TO "jg_admin" WITH CHECK (product_key='admin' and actor_user_id=(select auth.uid()) and target_user_id <> (select auth.uid()) and source='admin_web' and ((select iam.has_capability('admin.users.create')) or (select iam.has_capability('admin.users.update')) or (select iam.has_capability('admin.users.delete'))));
--> statement-breakpoint
CREATE POLICY "product_memberships_transaction_select" ON "iam"."product_memberships" AS PERMISSIVE FOR SELECT TO "jg_admin" USING (product_key in ('admin','portfolio') and user_id <> (select auth.uid()) and ((select iam.has_capability('admin.users.create')) or (select iam.has_capability('admin.users.update')) or (select iam.has_capability('admin.users.delete'))));
--> statement-breakpoint
CREATE POLICY "product_memberships_transaction_insert" ON "iam"."product_memberships" AS PERMISSIVE FOR INSERT TO "jg_admin" WITH CHECK (product_key in ('admin','portfolio') and user_id <> (select auth.uid()) and ((select iam.has_capability('admin.users.create')) or (select iam.has_capability('admin.users.update')) or (select iam.has_capability('admin.users.delete'))));
--> statement-breakpoint
CREATE POLICY "product_memberships_transaction_update" ON "iam"."product_memberships" AS PERMISSIVE FOR UPDATE TO "jg_admin" USING (product_key in ('admin','portfolio') and user_id <> (select auth.uid()) and ((select iam.has_capability('admin.users.create')) or (select iam.has_capability('admin.users.update')) or (select iam.has_capability('admin.users.delete')))) WITH CHECK (product_key in ('admin','portfolio') and user_id <> (select auth.uid()) and ((select iam.has_capability('admin.users.create')) or (select iam.has_capability('admin.users.update')) or (select iam.has_capability('admin.users.delete'))));
--> statement-breakpoint
CREATE POLICY "product_role_assignments_transaction_select" ON "iam"."product_role_assignments" AS PERMISSIVE FOR SELECT TO "jg_admin" USING (product_key='admin' and user_id <> (select auth.uid()) and ((select iam.has_capability('admin.users.create')) or (select iam.has_capability('admin.users.update')) or (select iam.has_capability('admin.users.delete'))));
--> statement-breakpoint
CREATE POLICY "product_role_assignments_transaction_insert" ON "iam"."product_role_assignments" AS PERMISSIVE FOR INSERT TO "jg_admin" WITH CHECK (product_key='admin' and user_id <> (select auth.uid()) and ((select iam.has_capability('admin.users.create')) or (select iam.has_capability('admin.users.update')) or (select iam.has_capability('admin.users.delete'))));
--> statement-breakpoint
CREATE POLICY "product_role_assignments_transaction_delete" ON "iam"."product_role_assignments" AS PERMISSIVE FOR DELETE TO "jg_admin" USING (product_key='admin' and user_id <> (select auth.uid()) and ((select iam.has_capability('admin.users.create')) or (select iam.has_capability('admin.users.update')) or (select iam.has_capability('admin.users.delete'))));
--> statement-breakpoint
CREATE POLICY "contact_rate_limits_transaction_select" ON "portfolio"."contact_rate_limits" AS PERMISSIVE FOR SELECT TO "jg_portfolio" USING (true);
--> statement-breakpoint
CREATE POLICY "contact_rate_limits_transaction_insert" ON "portfolio"."contact_rate_limits" AS PERMISSIVE FOR INSERT TO "jg_portfolio" WITH CHECK (true);
--> statement-breakpoint
CREATE POLICY "contact_rate_limits_transaction_update" ON "portfolio"."contact_rate_limits" AS PERMISSIVE FOR UPDATE TO "jg_portfolio" USING (true) WITH CHECK (true);
--> statement-breakpoint
CREATE POLICY "game_session_moves_transaction_select" ON "studio"."game_session_moves" AS PERMISSIVE FOR SELECT TO "jg_studio" USING ((select iam.has_capability('studio.games.play')));
--> statement-breakpoint
CREATE POLICY "game_session_moves_transaction_insert" ON "studio"."game_session_moves" AS PERMISSIVE FOR INSERT TO "jg_studio" WITH CHECK ((select iam.has_capability('studio.games.play')));
--> statement-breakpoint
CREATE POLICY "game_session_participants_transaction_select" ON "studio"."game_session_participants" AS PERMISSIVE FOR SELECT TO "jg_studio" USING ((select iam.has_capability('studio.games.play')));
--> statement-breakpoint
CREATE POLICY "game_session_results_transaction_select" ON "studio"."game_session_results" AS PERMISSIVE FOR SELECT TO "jg_studio" USING ((select iam.has_capability('studio.games.play')));
--> statement-breakpoint
CREATE POLICY "game_session_results_transaction_insert" ON "studio"."game_session_results" AS PERMISSIVE FOR INSERT TO "jg_studio" WITH CHECK ((select iam.has_capability('studio.games.play')));
--> statement-breakpoint
CREATE POLICY "game_session_results_transaction_update" ON "studio"."game_session_results" AS PERMISSIVE FOR UPDATE TO "jg_studio" USING ((select iam.has_capability('studio.games.play'))) WITH CHECK ((select iam.has_capability('studio.games.play')));
--> statement-breakpoint
CREATE POLICY "game_sessions_transaction_select" ON "studio"."game_sessions" AS PERMISSIVE FOR SELECT TO "jg_studio" USING ((select iam.has_capability('studio.games.play')));
--> statement-breakpoint
-- Exact grants for server-owned transactions; browser roles gain no privileges.
GRANT USAGE ON SCHEMA portfolio TO jg_portfolio;
GRANT SELECT, INSERT, UPDATE ON portfolio.contact_rate_limits TO jg_portfolio;
GRANT INSERT ON studio.game_session_moves TO jg_studio;
GRANT INSERT, UPDATE ON studio.game_session_results TO jg_studio;
GRANT INSERT, UPDATE ON iam.product_memberships TO jg_admin;
GRANT INSERT, DELETE ON iam.product_role_assignments TO jg_admin;
GRANT INSERT ON iam.access_audit_events TO jg_admin;
GRANT USAGE ON SCHEMA auth, iam_private TO jg_admin;
GRANT EXECUTE ON FUNCTION auth.uid() TO jg_admin;
--> statement-breakpoint
-- Security predicate only: no mutation and no Auth record fields are exposed.
CREATE FUNCTION iam_private.admin_target_exists(target uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$ SELECT EXISTS(SELECT 1 FROM auth.users WHERE id=target) $$;
REVOKE ALL ON FUNCTION iam_private.admin_target_exists(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION iam_private.admin_target_exists(uuid) TO jg_admin;
