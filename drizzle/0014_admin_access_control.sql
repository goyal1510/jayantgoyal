CREATE TABLE "iam"."access_rules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"capability_key" text NOT NULL,
	"condition" text NOT NULL,
	"start_hour" integer,
	"end_hour" integer,
	"enabled" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "access_rules_name_check" CHECK (length(btrim("iam"."access_rules"."name")) between 1 and 100),
	CONSTRAINT "access_rules_capability_check" CHECK ("iam"."access_rules"."capability_key" not like 'admin.access.%' and "iam"."access_rules"."capability_key" <> 'admin.console.enter'),
	CONSTRAINT "access_rules_condition_check" CHECK (("iam"."access_rules"."condition"='require_mfa' and "iam"."access_rules"."start_hour" is null and "iam"."access_rules"."end_hour" is null) or ("iam"."access_rules"."condition"='utc_hours' and "iam"."access_rules"."start_hour" is not null and "iam"."access_rules"."end_hour" is not null and "iam"."access_rules"."start_hour">=0 and "iam"."access_rules"."start_hour"<"iam"."access_rules"."end_hour" and "iam"."access_rules"."end_hour"<=24))
);

--> statement-breakpoint
ALTER TABLE "iam"."access_rules" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE INDEX "access_rules_capability_idx" ON "iam"."access_rules" USING btree ("capability_key") WHERE "iam"."access_rules"."enabled";
--> statement-breakpoint
CREATE OR REPLACE VIEW "iam"."current_capabilities" WITH (security_barrier = true, security_invoker = false) AS (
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
  and not exists (
    select 1 from iam.access_rules rule
    where rule.capability_key=capability.key and rule.enabled
    and not coalesce(case rule.condition
      when 'require_mfa' then (select auth.jwt()->>'aal')='aal2'
      when 'utc_hours' then
        extract(hour from (statement_timestamp() at time zone 'UTC'))>=rule.start_hour
        and extract(hour from (statement_timestamp() at time zone 'UTC'))<rule.end_hour
      else false end, false)
  )
);
--> statement-breakpoint
CREATE POLICY "access_audit_events_control_read" ON "iam"."access_audit_events" AS PERMISSIVE FOR SELECT TO "jg_admin" USING (exists(select 1 from iam.current_capabilities where capability_key='admin.access.read'));
--> statement-breakpoint
CREATE POLICY "access_audit_events_control_insert" ON "iam"."access_audit_events" AS PERMISSIVE FOR INSERT TO "jg_admin" WITH CHECK (actor_user_id=(select auth.uid()) and source='admin_web' and target_user_id is null and subject_type in ('role','access_rule') and exists(select 1 from iam.current_capabilities where capability_key='admin.access.manage'));
--> statement-breakpoint
CREATE POLICY "capabilities_admin_catalog" ON "iam"."capabilities" AS PERMISSIVE FOR SELECT TO "jg_admin" USING (true);
--> statement-breakpoint
CREATE POLICY "role_capabilities_admin_read" ON "iam"."role_capabilities" AS PERMISSIVE FOR SELECT TO "jg_admin" USING (exists(select 1 from iam.current_capabilities where capability_key='admin.access.read'));
--> statement-breakpoint
CREATE POLICY "role_capabilities_admin_manage" ON "iam"."role_capabilities" AS PERMISSIVE FOR ALL TO "jg_admin" USING (exists(select 1 from iam.roles r where r.key=role_key and not r.is_system) and exists(select 1 from iam.current_capabilities where capability_key='admin.access.manage')) WITH CHECK (capability_key not like 'admin.access.%' and exists(select 1 from iam.roles r join iam.capabilities c on c.key=capability_key where r.key=role_key and not r.is_system and (c.product_key=r.product_key or (r.product_key='admin' and c.product_key='portfolio'))) and exists(select 1 from iam.current_capabilities where capability_key='admin.access.manage'));
--> statement-breakpoint
CREATE POLICY "roles_admin_read" ON "iam"."roles" AS PERMISSIVE FOR SELECT TO "jg_admin" USING (true);
--> statement-breakpoint
CREATE POLICY "roles_admin_manage" ON "iam"."roles" AS PERMISSIVE FOR ALL TO "jg_admin" USING (not is_system and exists(select 1 from iam.current_capabilities where capability_key='admin.access.manage')) WITH CHECK (not is_system and scope_type='product' and product_key in ('admin','studio') and exists(select 1 from iam.current_capabilities where capability_key='admin.access.manage'));
--> statement-breakpoint
CREATE POLICY "access_rules_read" ON "iam"."access_rules" AS PERMISSIVE FOR SELECT TO "jg_admin" USING (exists(select 1 from iam.current_capabilities where capability_key='admin.access.read'));
--> statement-breakpoint
CREATE POLICY "access_rules_manage" ON "iam"."access_rules" AS PERMISSIVE FOR ALL TO "jg_admin" USING (exists(select 1 from iam.current_capabilities where capability_key='admin.access.manage')) WITH CHECK (exists(select 1 from iam.current_capabilities where capability_key='admin.access.manage'));
--> statement-breakpoint
ALTER TABLE "iam"."access_rules" ADD CONSTRAINT "access_rules_capability_key_capabilities_key_fk" FOREIGN KEY ("capability_key") REFERENCES "iam"."capabilities"("key") ON DELETE restrict ON UPDATE no action;

--> statement-breakpoint
GRANT SELECT,INSERT,UPDATE,DELETE ON iam.access_rules,iam.roles,iam.role_capabilities TO jg_admin;
GRANT SELECT ON iam.capabilities,iam.access_audit_events TO jg_admin;
--> statement-breakpoint
-- Seed control-plane capabilities only when the product and system roles exist.
INSERT INTO iam.capabilities(key,product_key,resource,action,description,is_sensitive)
SELECT 'admin.access.'||action,'admin','access',action,description,true
FROM (VALUES ('read','View roles, attribute rules, and access audit'),('manage','Manage custom roles and attribute rules')) AS c(action,description)
WHERE EXISTS(SELECT 1 FROM iam.products WHERE key='admin')
ON CONFLICT(key) DO NOTHING;
INSERT INTO iam.role_capabilities(role_key,capability_key)
SELECT r.key,c.key FROM iam.roles r CROSS JOIN iam.capabilities c
WHERE (r.key='admin.full_access' AND c.key IN ('admin.access.read','admin.access.manage'))
OR (r.key='admin.viewer' AND c.key='admin.access.read')
ON CONFLICT DO NOTHING;
