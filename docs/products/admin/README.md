# Admin

Admin is Jayant's private operations product at
[admin.jayantgoyal.com](https://admin.jayantgoyal.com). The current client is
`apps/admin/web`, workspace `@jayantgoyal/admin-web`, running locally on port 3002.

This page describes the coordinated IAM-aware client patch. It must be deployed
with, not before, the reviewed Supabase cutover described in the central
[schema ownership plan](../../shared-systems/data/schema-ownership.md).

## Product boundary

Admin provides privileged operational interfaces; it does not take ownership
of the domains it administers. Its current responsibilities are:

- Portfolio editorial overview and section workspaces;
- Portfolio Work, Blog, and public asset administration;
- identity profiles and independent Admin/Studio product access administration.

Portfolio owns its public content contract. Auth owns credentials, MFA, and
account security. Studio owns its product capabilities even though a reserved
Studio navigation domain exists with no active Admin workspace.

## Roles and access

The proxy requires a valid Supabase user, completes MFA step-up when a verified
factor exists, and evaluates the live `admin.console.enter` capability through
IAM. Roles bundle capabilities; clients do not infer authorization from role
names or JWT metadata.

If Admin cannot verify the session's MFA status, it returns a temporary error
before checking capabilities. Users with a verified factor must complete MFA
before opening Admin pages or using its APIs.

`admin.full_access` grants the current Admin, Portfolio, and access-management
capabilities. `admin.viewer` grants Admin entry plus read-only users, access,
and unpublished Portfolio content. The preserved operator accounts
`goyal151002@gmail.com` and `gacbbl@gmail.com` are backfilled with
`admin.full_access`. Other identities have no Admin access unless an authorized
operator explicitly activates their Admin membership and assigns one of these
roles.

Every elevated route reauthorizes its caller. Proxy admission alone is not
sufficient for service-role or Vercel-token access. `/unauthorized` and the
callback compatibility path are the only public destinations.

## Current workspaces

| Domain     | Active workspace                                                         | Viewer                   | Full access                        |
| ---------- | ------------------------------------------------------------------------ | ------------------------ | ---------------------------------- |
| Portfolio  | Overview, Home, About, Skills, Experience, Activity, Work, Blog, Contact | Read unpublished content | Read and mutate canonical CMS data |
| Operations | Users                                                                    | Read users               | Manage access                      |
| Studio     | None                                                                     | No implemented workspace | No implemented workspace           |

Several older granular URLs redirect to the current section-owned workspaces;
they are compatibility paths, not additional features. See [routes and
operations](routes-and-operations.md) for the complete catalog.

## Data and provider access

Admin consumes `@jayantgoyal/portfolio-contracts` to validate the same public
columns, JSON shapes, Blog records, section presentation, and assets that
Portfolio reads. Authorized APIs operate on `portfolio.*`, including
`portfolio.blog_posts`, and the `portfolio-assets` bucket.

Account administration combines `iam.profiles`, product memberships, and role
assignments with Supabase Auth emails. Users can be searched by name or email.
Each row opens a full-height access sheet: authorized operators independently
assign Admin Viewer/Full access or Studio Member, or revoke the selected product.
Viewers can inspect the same sheet without changing it. Account/profile status
and Auth membership are visible; Portfolio CMS capabilities follow the Admin
role. Profile lifecycle and Auth access remain separate account-security flows.

Each product change requires confirmation. The browser reloads canonical state
after success and reports results through Sonner. Mutation APIs bind the actor
to the verified session, require a same-origin request, allowlist product/role
pairs, and use a locked Drizzle transaction under `jg_admin`. The transaction
rechecks the exact create/update/delete capability, rejects self-edits and stale
membership revisions, and records an IAM audit event atomically. Auth email
lookup is the only service-role operation in this directory and follows a live
`admin.users.read` check. No application database functions are used.

Access Control at `/access-control` provides Users, Roles, Attribute Rules,
and Audit views. Operators can create custom Admin/Studio roles, select existing
product permissions, assign them in Users, and edit or delete unassigned custom
roles. System roles remain immutable recovery defaults. Admin roles may also
grant Portfolio CMS permissions; Studio roles remain Studio-only.

Attribute rules require verified session MFA (AAL2) or a same-day UTC hour window
for a selected capability. All enabled rules must pass in the live database
capability view, so server APIs, RLS and Storage capability checks agree.
Rules only narrow RBAC grants; ownership and membership boundaries remain fixed.
Control-plane read/manage and Admin entry cannot be restricted by these rules.
Every edit uses revision protection, explicit confirmation, and atomic audit.
Viewers can inspect but cannot mutate. `pnpm test:db:access-control:local` tests
these boundaries against disposable local PostgreSQL.

The product-access regression runner is
`pnpm test:db:access:local`.
It uses a disposable local PostgreSQL cluster and never writes hosted records.

The Portfolio hero editor treats public person identity as read-only shared
configuration. It edits mutable positioning and SEO-description content, then
derives the preview title from the shared person name and the selected role.

The Experience workspace edits separate career entries with start date,
optional inclusive end date (empty for ongoing work), and a “Count toward
experience” switch. New entries require a start date; existing undated history
can retain its period label while excluded. Timeline visibility is independent
of inclusion in the calculated total. Invalid date order and counted entries
without a start date are rejected by the database as well as editor validation.
The About editor owns narrative and manual facts; its experience duration is
derived from the career entries rather than entered as a second fact.

## Internal architecture

- `src/proxy.ts` owns request admission, MFA redirect, and access-level headers.
- `src/lib/access.ts` owns the Admin capability vocabulary and caller checks.
- `src/lib/config/nav-config.ts` owns active access-aware navigation domains.
- `src/lib/config/portfolio-route-map.ts` owns compatibility redirects.
- `src/app/api/portfolio/[table]/helpers.ts` owns Portfolio allowlists,
  validation, authorization, and revalidation.
- `src/app/api/blog/[table]/helpers.ts` owns Blog allowlists and validation.
  Admin uses `@jayantgoyal/identity`, `@jayantgoyal/web-auth`,
  `@jayantgoyal/web-brand`, `@jayantgoyal/web-urls`, `@jayantgoyal/web-seo`,
  `@jayantgoyal/web-ui`, and shared tooling/style packages. It does not export a
  reusable application API.

## Environment and security

The environment contract is `apps/admin/web/.env.example`. Supabase anonymous
values support normal session/RLS behavior; the service-role key is used only
after route-specific capability authorization. Auth/session variables support
the shared web cookie and canonical Auth redirects.

Admin is non-indexable and intentionally has no installable web manifest.
Responses carrying identity or role data must remain private. Logs must not
expose tokens or Auth user metadata.

## Change checklist

When adding an operation, define the domain owner, minimum capability, MFA/recent-auth
requirement, explicit resource allowlist, validation, elevated credential
boundary, audit/observability need, and degraded behavior. Update navigation,
route catalog, environment ownership, tests, and owning product documentation.

Direct product links and account menus provide cross-product navigation; see the
[shared navigation contract](../../shared-systems/design-and-brand/README.md).

Admin uses the shared application shell and compact footer.
See the [shared layout contract](../../shared-systems/design-and-brand/README.md#application-shell-and-footer)
for divider alignment, scrolling, and account-menu sizing.

## Blog editor

Blog articles have dedicated detail, edit and creation routes under
`/portfolio/blog`. Selecting an article in Content Queue opens its read-only
detail page and closes the tool panel while keeping its icon rail. Edit, create, visibility and delete actions reflect independently
verified live capabilities; viewers never receive the editor from a Quick tools
link or a direct edit URL. Mutation APIs reauthorize every write.

Editing uses a normal page inside the Admin shell, with Save and Cancel beside
the title in a sticky header. The application footer remains owned by the shell.
Title and content come first, with Edit/Preview views. Post Settings groups the
slug, excerpt, cover, tags, publication date and visibility; it starts collapsed
on phones. A Markdown toolbar formats selected text while stored content remains
Markdown. Required-field errors reveal settings before moving focus. Cancel,
internal navigation and reload protect unsaved changes; failed saves retain the
draft. Publish Checks links to the relevant editor field for writers and shows
read-only findings for viewers. Legacy `?edit=<id>&field=<field>` links redirect
to the canonical editor, which sends viewers to article details.

Portfolio read-only access is centered in the top bar, with the same responsive
width and 36px height as Search, rather than a content banner. Desktop shows a yellow status with a focusable explanation; mobile
shows a warning icon that opens an automatically dismissed notification.
Breadcrumbs provide the return link from article details to Blog.

Users and Roles share a feature-by-action permission matrix with product filters
and permission search. The user view uses the shared searchable shadcn Combobox for account selection,
with role assignments above the matrix. Cells contain compact tick/cross controls:
outlined green/gray indicates role defaults, while filled green/red indicates
explicit user overrides. A per-cell reset icon restores role inheritance.
One legend explains the colors; hover/focus details retain the permission source
and effective access, including MFA or other restrictions. Role assignment stays in the same workspace. Reset overrides stages a
return to role defaults; Discard drops the local draft. A review dialog precedes
each save. Views and selected users remain locked while a draft is unsaved.
The role picker and product filters also use the shared Combobox. Existing role metadata stays in collapsed Role settings so the permission grid remains primary. The role view edits the same compact action matrix and can duplicate a protected system
role into a custom role. Users directory rows link directly to the user's matrix.

Overrides require Full access, cannot edit the caller or recovery permissions,
and remain subordinate to product admission, ownership and attribute rules.
The server fingerprint detects concurrent changes, and an entire user diff plus
its audit event is atomic. The local regression runner is
`pnpm test:db:user-permissions:local`.
