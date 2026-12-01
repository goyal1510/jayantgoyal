# Database schema ownership and evolution

This page defines the deployed Supabase ownership model and the rules for
evolving it. Canonical schema snapshots and the linked project describe deployed behavior.
Maintained Drizzle definitions author tables, constraints, indexes and table RLS
policies and views; forward SQL migrations author grants and platform
objects. Both use the single Drizzle migration workflow described in
[Drizzle and Supabase](drizzle.md).

The Supabase normalization uses the existing `jayantgoyal` project
(`orwfvyditlguqvxvztkw`) and its existing `auth.users` identity boundary. A
second Supabase project is not part of the approved architecture.

## Current physical structure

The project contains five application schemas:

| Physical schema | Tables | Current contents                                                    |
| --------------- | -----: | ------------------------------------------------------------------- |
| `foundation`    |      0 | Empty private legacy namespace                                      |
| `iam`           |     15 | Profiles, access, workforce, roles, capabilities, policy, and audit |
| `iam_private`   |      0 | Empty private legacy namespace                                      |
| `studio`        |     22 | Studio workspaces, games, personalization, and file metadata        |
| `portfolio`     |     14 | Portfolio, Blog, LinkedIn planning, and contact-abuse state         |

The predecessor `jg_account` and `jg_app` schemas no longer exist.

## Ownership model

| Schema        | Responsibility                                                                                                           | Data API posture                                                                          |
| ------------- | ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| `foundation`  | Empty legacy namespace; shared expressions live in Drizzle                                                               | Private; never an exposed schema                                                          |
| `iam`         | Canonical profiles, product entitlements, workforce membership, roles, capabilities, policy acceptance, and access audit | Expose only intentional self-service/read operations; privileged mutation remains trusted |
| `iam_private` | Empty legacy namespace; authorization views live in IAM                                                                  | Private; never a Data API schema                                                          |
| `studio`      | Studio tools, workspaces, games, personalization, and Studio file metadata                                               | RLS-protected operations with IAM product/capability checks                               |
| `portfolio`   | Portfolio and Blog content, private LinkedIn publication planning, and abuse-control state                               | Selected public reads and capability-authorized Admin writes                              |

Supabase-managed `auth`, `storage`, `realtime`, and `extensions` retain their
platform ownership. Application migrations must not rename or add arbitrary
objects inside those schemas. Supabase currently treats Storage metadata as
read-only for file operations, and hosted Realtime now blocks modifications to
objects inside its managed schema.

This is the deployed structure. Future migrations must keep shared database
primitives private, central access state in IAM, and product resources in the
owning product schema.

Admin’s Users screen manages the existing Admin and Studio product roles through
restricted, capability-authorized transactions. Mutation policies permit those
products while preserving target-versus-actor protection. Portfolio membership
continues to accompany an Admin grant; Auth membership is provisioned separately.
Product-role changes and their access audit events commit or roll back together.

## Identity and access model

Supabase Auth answers who authenticated. IAM answers whether that user is an
active ecosystem subject, which protected product they may enter, and which
baseline capabilities they hold. Each product then applies resource-specific
attributes and invariants.

The authorization decision is:

```text
authenticated session
AND active IAM profile
AND active product membership or explicit public-access rule
AND assigned role grants the requested capability
AND product/resource attributes permit the action
AND the session satisfies any required MFA assurance
```

RBAC grants baseline capabilities. Product-owned ABAC narrows those grants by
ownership, membership, resource state, privacy, time, or session assurance. UI
visibility is advisory only; RLS or a trusted server operation makes the
authoritative decision.

IAM consists of the smallest structures needed for the accepted
access model:

| IAM object                   | Responsibility                                                                                                   |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `profiles`                   | One canonical profile per `auth.users` identity; names, avatar state, and lifecycle status, but no embedded role |
| `products`                   | Stable keys for the implemented Auth, Portfolio, Studio, and Admin products                                      |
| `product_memberships`        | Whether a user has active protected access to a product, including validity and revocation state                 |
| `workforces`                 | Operator-owned workforce boundaries; not a generic public tenant system                                          |
| `workforce_memberships`      | User affiliation and workforce status                                                                            |
| `roles`                      | Named role definitions scoped to a product or workforce                                                          |
| `capabilities`               | Stable, product-owned `product.resource.action` vocabulary such as `studio.files.read`                           |
| `role_capabilities`          | Capabilities granted by a role                                                                                   |
| `product_role_assignments`   | Typed product-scope role assignments with foreign keys                                                           |
| `workforce_role_assignments` | Typed workforce-scope role assignments with foreign keys                                                         |
| `policy_versions`            | Version registry for product policies such as Studio terms                                                       |
| `policy_acceptances`         | User acceptance of an exact policy version, replacing an unversioned terms boolean                               |
| `access_audit_events`        | Append-only evidence for privileged entitlement and role changes                                                 |

Typed product and workforce assignments are preferred over a polymorphic
`scope_type`/`scope_id` pair without referential integrity. Product-local
resource roles remain product-owned rather than moving into central IAM.

Roles are bundles, never part of a capability key. `admin.full_access` grants
the current Admin, Portfolio CMS, and access-management CRUD;
`admin.viewer` grants Admin entry and read capabilities only. An Admin viewer
must have an explicit active Admin membership and role assignment. New Auth
users receive an IAM profile and Auth membership only, so they do not gain
Studio or Admin access implicitly.

The normalization backfill assigns both `goyal151002@gmail.com` and
`gacbbl@gmail.com` `admin.full_access` plus `studio.member`. The former remains
the `jayant-operations` workforce owner and the latter is its administrator.
Both have the same current read/create/update/delete product capabilities;
workforce ownership transfer remains a separate audited capability granted only
through `operations.owner`.

## Structural invariants

Application schema changes preserve these invariants:

- Make owner and required parent foreign keys non-null where the application
  already requires them.
- Remove `ist_timestamp` text and use the canonical timezone-aware creation
  timestamp; locale rendering belongs in the client.
- Add non-negative and range constraints for calculation quantities, file
  sizes/counts, typing metrics, and other values that currently rely on UI
  validation.
- Keep the currently consumed file deletion fields temporarily, but enforce
  their equivalence and the partial unique index for active file paths.
- Remove file version fields that are not backed by a real version aggregate;
  do not preserve placeholder capability in the schema.
- Bind Drizzle transactions to verified identity and `auth.uid()`. Keep
  privileged multi-row commands server-only.
- Prevent game participants from directly rewriting authoritative session
  state. Ordered game transitions go through the transactional command.
- Define participant visibility consistently so joined players can read the
  participant rows required by the game UI without exposing unrelated rooms.
- Index every foreign key and every subject, product, capability, membership,
  status, and resource column used by RLS.

## Grants, RLS, and function hardening

The predecessor snapshots contained broad schema defaults and object grants.
Several Studio tables granted DML to `anon`, and several file functions were
callable by `anon` while accepting a user ID. `soft_delete_file` was also a
`SECURITY DEFINER` function without an internal `auth.uid()` equality check.
These contracts must not be reintroduced.

The current rules are:

1. Revoke broad default privileges before creating application objects.
2. Grant only the operation each role requires; RLS and grants are separate
   controls.
3. Enable RLS on every table in an exposed schema and use both `USING` and
   `WITH CHECK` for ownership-preserving updates.
4. Do not grant Studio persistence to `anon`; public browser-local tools do not
   need database DML.
5. Keep permission views caller-filtered and protected by security barriers and
   explicit grants. Their owner read privileges deliberately avoid recursive
   IAM RLS; never expose unfiltered private rows to browser roles.
6. Require current database membership/capability state for revocation-
   sensitive actions. JWT claims may be navigation hints but are not the sole
   authority because they remain stale until refresh.
7. Step an enrolled factor up to AAL2 before privileged operations. Making MFA
   enrollment mandatory for every access administrator remains a separate
   policy decision and must not be implied by the database role alone.

Supabase documents the distinction between Data API grants and RLS in
[Securing your API](https://supabase.com/docs/guides/api/securing-your-api) and
recommends keeping security-definer helpers outside exposed schemas in [Row
Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security).

Portfolio computes the public experience total through a Drizzle aggregate
transaction. The restricted backend login can read only start/end dates and
the inclusion flag, including hidden career intervals. The API returns only
the combined month count. Ordinary public row reads still assume `anon` and
retain visibility RLS; Admin mutations retain their capability checks.

## Storage and Realtime

The current buckets are `studio-files`, `portfolio-assets`, and
`profile-avatars`.

- `portfolio-assets` and `profile-avatars` retain their explicit ownership.
- `studio-files` is the private Studio object boundary. File-object upload,
  move, copy, and deletion use the Storage API. The empty predecessor
  `private-files` bucket has been removed.
- Rebuild Storage policies against user ownership plus the relevant IAM
  product capability. A service-role upload has no automatic user owner and
  therefore needs explicit application ownership validation.

`studio.scratchpad_entries`, `scratchpad_statuses`, `scratchpad_tags`,
`scratchpad_card_tags`, `scratchpad_links`, and `scratchpad_attachments` are explicitly included in
`supabase_realtime`.
Historical Messenger tables remain removed. Retained client subscriptions use
the `studio` schema name.

## Evolution contract

- Use reviewed forward migrations; never edit applied history or restore the
  retired schema names as compatibility aliases.
- Coordinate schema/API contract changes with every consuming client. A
  database rename is not an application deployment.
- Refresh every affected canonical schema snapshot after a hosted apply.
- Recheck grants, RLS, function ACLs, publication membership, Storage policy,
  and operation-level capability behavior.
- Use a reviewed forward fix if hosted verification fails.
- `pnpm test:db:linked` performs hosted writes and requires explicit
  authorization.

## Studio personal workspace ownership

Expense Tracker owns accounts, settings, category trees, transactions and
monthly budgets under `studio.finance_*`; `iam` owns the exact
`studio.finance.read/create/update/delete` capabilities. Board structure,
cards, links, file-attachment relationships and view preferences remain
Studio-owned. Attachments reference existing File Manager metadata; they do
not create a second Storage bucket or ownership model. No Activity Tracker
objects or capabilities are introduced.

Finance and board schema/API changes require coordinated client deployment as
described in [Studio](../../products/studio/README.md#workspace-database-contract).
Do not refresh a hosted snapshot from a disposable local test database.

## Configurable authorization

Admin Access Control manages custom product roles and their capability bundles
under the protected admin.access.manage capability. System roles are immutable;
custom roles cannot acquire access-control administration. Role edits and account
assignments serialize under one transaction lock.

IAM access_rules adds conjunctive restrictions to current_capabilities. The
verified session assurance (AAL2) and database UTC hour are the supported attributes.
Rules cannot grant a capability, relax product ownership, or restrict control-plane
recovery and Admin entry. Disabled rules have no effect. All edits use loaded
revisions and append an audit event in the same transaction.

Per-user exceptions live in iam.user_permission_overrides, keyed by user and
capability. Explicit denial takes precedence over role grants; explicit allowance
can grant a capability outside the user's role. Deleting the exception restores
inheritance. Active profile/product membership, resource ownership, and attribute
rules remain mandatory. Admin entry and access-control administration are protected
from overrides, and operators cannot edit themselves. Reviewed user diffs and
their before/after audit records commit atomically with a fingerprint of loaded
permissions. Matrix reads include live product and workforce inheritance.
