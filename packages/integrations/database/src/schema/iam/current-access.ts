import { sql } from "drizzle-orm";
import { text, uuid } from "drizzle-orm/pg-core";
import { iam } from "../schemas";

/**
 * Caller-filtered authorization views deliberately use the owner's read boundary,
 * like the former SECURITY DEFINER predicates. They expose only the caller's
 * effective access, never the underlying private IAM rows. Security barriers
 * prevent caller predicates from being pushed ahead of the identity filter.
 */
export const iamCurrentProducts = iam
  .view("current_products", {
    product_key: text("product_key").notNull(),
  })
  .with({ securityBarrier: true, securityInvoker: false }).as(sql`
  select membership.product_key
  from iam.product_memberships membership
  join iam.profiles profile on profile.user_id=membership.user_id
  join iam.products product on product.key=membership.product_key
  where membership.user_id=(select auth.uid())
    and membership.status='active' and membership.valid_from<=now()
    and (membership.expires_at is null or membership.expires_at>now())
    and profile.status='active' and product.status='active'
`);

export const iamCurrentCapabilities = iam
  .view("current_capabilities", {
    capability_key: text("capability_key").notNull(),
  })
  .with({ securityBarrier: true, securityInvoker: false }).as(sql`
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
`);

/** Exposes only sessions the caller can already read through participant RLS. */
export const iamCurrentGameSessions = iam
  .view("current_game_sessions", {
    session_id: uuid("session_id").notNull(),
  })
  .with({ securityBarrier: true, securityInvoker: false }).as(sql`
  select participant.session_id from studio.game_session_participants participant
  where participant.user_id=(select auth.uid()) and participant.left_at is null
    and exists(select 1 from iam.current_capabilities where capability_key='studio.games.read')
`);

/** Backend-only UUID existence lookup; no user attributes or public SELECT grant. */
export const iamAdminTargets = iam
  .view("admin_targets", {
    id: uuid("id").notNull(),
  })
  .with({ securityBarrier: true, securityInvoker: false })
  .as(sql`select id from auth.users`);
