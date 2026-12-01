CREATE TABLE "iam"."user_permission_overrides" (
	"user_id" uuid NOT NULL,
	"capability_key" text NOT NULL,
	"effect" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_permission_overrides_user_id_capability_key_pk" PRIMARY KEY("user_id","capability_key"),
	CONSTRAINT "user_permission_overrides_effect_check" CHECK (effect in ('allow','deny')),
	CONSTRAINT "user_permission_overrides_protected_check" CHECK (capability_key not like 'admin.access.%' and capability_key<>'admin.console.enter')
);

--> statement-breakpoint
ALTER TABLE "iam"."user_permission_overrides" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE OR REPLACE VIEW "iam"."current_capabilities" WITH (security_barrier = true, security_invoker = false) AS (
  select capability.key as capability_key from iam.capabilities capability
  where capability.product_key in (select product_key from iam.current_products)
  and (
    exists(select 1 from iam.user_permission_overrides o where o.user_id=(select auth.uid()) and o.capability_key=capability.key and o.effect='allow')
    or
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
  and not exists(select 1 from iam.user_permission_overrides o where o.user_id=(select auth.uid()) and o.capability_key=capability.key and o.effect='deny')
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
CREATE POLICY "access_audit_events_override_insert" ON "iam"."access_audit_events" AS PERMISSIVE FOR INSERT TO "jg_admin" WITH CHECK (actor_user_id=(select auth.uid()) and target_user_id<>(select auth.uid()) and source='admin_web' and subject_type='permission_override' and exists(select 1 from iam.current_capabilities where capability_key='admin.access.manage'));
--> statement-breakpoint
CREATE POLICY "user_permission_overrides_read" ON "iam"."user_permission_overrides" AS PERMISSIVE FOR SELECT TO "jg_admin" USING (exists(select 1 from iam.current_capabilities where capability_key='admin.access.read'));
--> statement-breakpoint
CREATE POLICY "user_permission_overrides_manage" ON "iam"."user_permission_overrides" AS PERMISSIVE FOR ALL TO "jg_admin" USING (user_id<>(select auth.uid()) and exists(select 1 from iam.current_capabilities where capability_key='admin.access.manage')) WITH CHECK (user_id<>(select auth.uid()) and exists(select 1 from iam.current_capabilities where capability_key='admin.access.manage'));
--> statement-breakpoint
ALTER TABLE "iam"."user_permission_overrides" ADD CONSTRAINT "user_permission_overrides_user_id_profiles_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "iam"."profiles"("user_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "iam"."user_permission_overrides" ADD CONSTRAINT "user_permission_overrides_capability_key_capabilities_key_fk" FOREIGN KEY ("capability_key") REFERENCES "iam"."capabilities"("key") ON DELETE restrict ON UPDATE no action;

--> statement-breakpoint
GRANT SELECT,INSERT,UPDATE,DELETE ON iam.user_permission_overrides TO jg_admin;
