CREATE POLICY "products_matrix_read" ON "iam"."products" AS PERMISSIVE FOR SELECT TO "jg_admin" USING (exists(select 1 from iam.current_capabilities where capability_key='admin.access.read'));
--> statement-breakpoint
CREATE POLICY "workforce_memberships_matrix_read" ON "iam"."workforce_memberships" AS PERMISSIVE FOR SELECT TO "jg_admin" USING (exists(select 1 from iam.current_capabilities where capability_key='admin.access.read'));
--> statement-breakpoint
CREATE POLICY "workforce_role_assignments_matrix_read" ON "iam"."workforce_role_assignments" AS PERMISSIVE FOR SELECT TO "jg_admin" USING (exists(select 1 from iam.current_capabilities where capability_key='admin.access.read'));
--> statement-breakpoint
CREATE POLICY "workforces_matrix_read" ON "iam"."workforces" AS PERMISSIVE FOR SELECT TO "jg_admin" USING (exists(select 1 from iam.current_capabilities where capability_key='admin.access.read'));

--> statement-breakpoint
GRANT SELECT ON iam.products,iam.workforces,iam.workforce_memberships,iam.workforce_role_assignments TO jg_admin;
