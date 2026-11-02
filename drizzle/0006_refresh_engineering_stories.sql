-- Editorial refresh based on existing public career records and current product code.
-- Content only: preserve hero, publication flags, imagery, permissions, and schema.
-- The Drizzle runner supplies the transaction and immutable migration ledger.
--> statement-breakpoint
UPDATE portfolio.about SET
  headline = 'I build the interface, the data model, and the workflow between them.',
  objective = 'My work connects product interfaces with the queries, permissions, and integrations behind them. I focus on making those paths understandable to maintain and dependable to use.',
  story = ARRAY['I''m Jayant Goyal, a Full-Stack Software Engineer based in Hyderabad, India. As an Associate Product Engineer at Neuraoak Technologies Private Limited / CodeSync Health, Inc., I work across CodeSync RCM and CodeSync Capture on healthcare operations, integrations, and automation.', 'My work includes Insurance AR queues, payer integrations, ERA/EOB extraction, and charge-posting automation with Tebra. Improving a queue means following the whole request: what the operator needs, which fields are fetched, how results are cached, and which tenant can see them. The CodeSync case study separates my contributions from platform-level results.', 'Outside work, I build and operate Portfolio, Studio, Admin, and Auth in one TypeScript monorepo. Portfolio presents published work; Admin manages the CMS; Studio brings together tools and private workspaces; Auth owns account entry and security. I moved their application queries and business transactions to Drizzle while keeping Supabase for PostgreSQL hosting, Auth, Storage, and Realtime.', 'My route into engineering included nonprofit field campaigns, a software-development internship at HighRadius, and an eight-month Internshala Full Stack Development program. Speaking with families during fieldwork taught me to understand the situation behind a request. Building and maintaining software gave me a practical way to act on that habit.']::text[],
  updated_at = now()
WHERE id = '302c0367-c9cc-4bf0-b4b3-c89bb32793bb';
--> statement-breakpoint
UPDATE portfolio.section_content SET
  description = 'Jayant Goyal is a Full-Stack Software Engineer in Hyderabad, working on CodeSync RCM and CodeSync Capture and building Portfolio, Studio, Admin, and Auth.',
  updated_at = now()
WHERE section_key = 'about';
--> statement-breakpoint
UPDATE portfolio.work SET
  case_study = '{"outcome": "- Insurance AR page-load time: approximately 15 seconds → 2 seconds, approximately 87% lower elapsed time.\n- Manual claim checks: reduced by 70% through payer API integrations and ERA/EOB extraction.\n- Feature-development time: reduced by 30% through shared-component consolidation.\n- Observed platform volume: 2,500+ claims per month for one client. This is platform volume, not individual output or a load-tested capacity.\n- Platform uptime: 99.2%. This is a platform-level result, not an SLA or a claim of sole responsibility.", "problem": "Insurance AR operators needed faster access to claim queues and fewer repetitive checks before moving work forward. My contribution across CodeSync RCM and CodeSync Capture included those workflows, related integrations, and charge-posting automation.", "security": "I implemented Supabase RLS-based tenant isolation across development, staging, and production environments. This public account describes the work at a category level.", "solution": "At Neuraoak Technologies Private Limited / CodeSync Health, Inc., I work as an Associate Product Engineer across CodeSync RCM and CodeSync Capture. I owned Insurance AR workflows and queues, integrated payer checks and ERA/EOB extraction, and built Tebra charge-posting automation using API and UI paths.\n\nFor queue performance, I worked on selective field fetching, TTL caching, queue optimization, and warm/cold-start handling. Those changes addressed the path from requesting claim information to making it available to the operator.", "decisions": [{"title": "Follow the complete queue-loading path", "detail": "Selective field fetching, TTL caching, queue optimization, and warm/cold-start handling all contributed. The published result describes their combined effect rather than attributing it to one query or library."}, {"title": "Connect repetitive checks to integrations", "detail": "Payer API integration and ERA/EOB extraction supported claim checks; Tebra charge posting combined API and UI automation."}, {"title": "Keep tenant access part of the data model", "detail": "Supabase RLS-based tenant isolation was implemented across development, staging, and production environments."}], "tradeoffs": "The outcomes below are previously reported project results, not a new controlled benchmark. They do not isolate the effect of each optimization, and platform volume and uptime are not individual output, capacity guarantees, or an SLA. This case study keeps employer implementation details and operational records private.", "architecture": "The work uses React, Next.js, TypeScript, and Supabase. Insurance AR page-load improvements included selective field fetching, TTL caching, queue optimization, and warm/cold-start handling. Payer APIs and ERA/EOB extraction support claim checks. Tebra charge posting combines API and UI automation.", "next_improvement": "Add approved measurement context, including the compared workflow and test conditions, before presenting a more detailed performance breakdown."}'::jsonb,
  updated_at = now()
WHERE slug = 'codesync';
--> statement-breakpoint
UPDATE portfolio.work SET
  short_description = 'A Next.js portfolio with a shared PostgreSQL CMS, Drizzle content queries, technical case studies, and public aggregate analytics.',
  contribution = 'Built the public site, its CMS integration, and server-side content and provider boundaries.',
  case_study = '{"outcome": "Visitors can move from a project summary to its implementation, tradeoffs, and related writing. Admin and Portfolio use the same records, and public content queries stay constrained by RLS. The deployed pages can be checked through the live site, with implementation details in the linked articles.", "problem": "I needed to update experience, project evidence, and articles without maintaining the same facts in both CMS records and source files. The public site also needed to distinguish published work from drafts without depending on a visitor being signed in.", "security": "Public selects are column-limited. Administrative writes never run in this app. Contact submissions are validated and throttled; I do not persist raw network identifiers as a lead database. Analytics on the public site are aggregate Cloudflare signals, not visitor dossiers.", "solution": "Portfolio reads published CMS content through typed Server Components and a one-minute cache. Work visibility and case-study publication are separate controls; hidden or unpublished studies do not become public detail pages.\n\nThe name comes from a shared identity registry, while positioning, biography, and project narratives stay editable in the CMS. Résumé delivery, contact email, GitHub activity, and aggregate Cloudflare analytics have their own server-side provider boundaries. See [the CMS walkthrough](/blog/portfolio-cms-with-one-source-of-truth) and [the Drizzle migration](/blog/moving-four-apps-to-drizzle).", "decisions": [{"title": "Keep one source for editable content", "detail": "Missing required CMS records surface as errors instead of silently falling back to a second static biography or project catalog."}, {"title": "Use a restricted public reader", "detail": "Portfolio uses its own database login and anonymous RLS for public content, including requests from signed-in administrators. It has no service-role client."}, {"title": "Make discovery part of publishing", "detail": "Published pages supply canonical URLs, sitemap entries, and person or article structured data. Blog and case-study bylines link back to About."}], "tradeoffs": "CMS reads introduce database and cache dependencies. Incremental regeneration can briefly serve older content after a save; I accept that freshness window to avoid fetching every editorial record on every visit. Provider failures have their own fallback or unavailable states rather than inventing replacement content.", "architecture": "A product-owned loader composes public content reads into one SQL statement through Drizzle. It selects explicit columns from the portfolio schema under anonymous RLS, then maps the results into editorial view models.\n\nAdmin writes the same content contract through authorized operations. Portfolio owns its editorial components; identity, URL, SEO, and content contracts are shared packages. This keeps the public reading experience separate from the authenticated application shell.", "next_improvement": "Add a preview and field-level comparison before publication, then measure the reading experience across devices using the existing aggregate performance signals."}'::jsonb,
  updated_at = now()
WHERE slug = 'portfolio';
--> statement-breakpoint
UPDATE portfolio.work SET
  short_description = 'A Next.js suite of browser tools, games, and private workspaces, with Drizzle transactions and Supabase Auth, Storage, and Realtime.',
  contribution = 'Built the catalog, workspace APIs, and file and game transaction paths.',
  case_study = '{"outcome": "The deployed catalog combines public utilities with authenticated file and workspace operations. The migration kept existing API contracts while moving application queries and business commands into product-owned Drizzle transactions.", "problem": "Useful tools die as unrelated demos: a new URL, a new nav, a new auth story. I needed one product a person can actually use—utilities in the browser, private files, games, and small workspaces—without turning the public portfolio into a junk drawer of every experiment.", "security": "Protected operations use verified sessions, live product access, and resource policies. Signed file access follows ownership checks. Direct browser mutations are restricted where they could bypass transaction-owned validation. Supabase Realtime does not replace authorization.", "solution": "Studio brings public utilities and account-owned workspaces into one catalog. A visitor can use a browser formatter without creating a workspace; private files and persisted workspace records follow authenticated paths.\n\nFile Manager uses private storage and signed access. Expense Tracker keeps financial records within the owning workspace. Auth owns interactive sign-in, while Studio enforces session, membership and resource authorization.\n\nRuntime registries define the catalog, navigation and access classification. This keeps a growing collection of tools from becoming unrelated pages with inconsistent entry points.", "decisions": [{"title": "Keep the catalog executable", "detail": "Registries drive the available tools and their navigation and access rules, so the catalog stays tied to implemented routes."}, {"title": "Match persistence to the operation", "detail": "Browser-only utilities do not need an account-owned database record. Persisted workspaces, signed file access, and game actions use authenticated product APIs."}, {"title": "Preserve atomic game changes", "detail": "A session lock and transaction protect validation and writes together. Realtime is a delivery mechanism, not authority to accept a move."}], "tradeoffs": "A shared suite needs regression checks across navigation, access, and persisted workflows. File objects and metadata also span two systems: a database transaction cannot atomically commit a Storage upload, so the file API retains compensation behavior.", "architecture": "Runtime registries define the catalog and access classification. Product API routes validate requests and run Drizzle transactions against the studio schema with verified identity and RLS. File metadata stays in PostgreSQL; file objects remain in Supabase Storage. Realtime subscriptions carry updates after accepted changes.\n\nGame actions lock the session row, validate participation and move sequence, and write the move, session state, and result together. These commands now run in TypeScript transactions rather than custom database RPCs. The [Drizzle migration article](/blog/moving-four-apps-to-drizzle) explains that boundary.", "next_improvement": "Add operational measurements around signed file access and game-action latency, including failure and concurrency cases, before making performance claims about those workflows."}'::jsonb,
  updated_at = now()
WHERE slug = 'studio';
--> statement-breakpoint
UPDATE portfolio.work SET
  short_description = 'A private CMS for Portfolio and Blog, with shared validation contracts, live capability checks, and Drizzle writes.',
  contribution = 'Built the CMS workspaces, publishing controls, and capability-authorized content operations.',
  case_study = '{"outcome": "Content updates reach the same CMS records used by the public site without a code change for each edit. Read-only and editing access remain distinct, and database transport changes stay behind the existing APIs.", "problem": "Editorial changes should not require editing application source, but hiding an editor route is not enough to protect a CMS. Admin needed to write the same records Portfolio reads while checking the caller at each privileged operation.", "security": "The app is private. MFA step-up applies when a factor exists. Service-role and Vercel tokens never ship to the browser. Public Portfolio queries never receive unpublished rows or privileged credentials.", "solution": "Admin provides section-owned editing workspaces for Portfolio and Blog. Forms and API handlers share typed content contracts with the public reader. Work visibility and case-study publication remain explicit controls; Blog records have their own publication state.\n\nThe editor validates a write, checks the live caller capability, and updates the canonical content through Drizzle. Auth owns interactive entry and account security; Admin owns whether that identity can perform an editorial or access-management operation.", "decisions": [{"title": "Share the record contract", "detail": "The form, write API, and public reader agree on fields and publication rules instead of maintaining three interpretations of the same content."}, {"title": "Authorize the operation, not just the page", "detail": "Admission to Admin does not grant every write. Live capabilities distinguish read-only access from content and access-management mutations."}, {"title": "Reduce latency across the request path", "detail": "The applications now run in Vercel’s Mumbai region near the database. Repeated auth work and database reads were reduced alongside the Drizzle migration; no isolated ORM speedup is claimed."}], "tradeoffs": "A separate editor adds deployment and session coordination. Explicit capabilities and shared contracts require maintenance, but make the difference between reading a draft and publishing it visible in the implementation.", "architecture": "The request proxy handles admission and MFA step-up where required. API handlers still authorize their specific operation. Product data modules run validated CMS and IAM commands through the restricted Admin database boundary. Supabase platform administration remains server-side and capability-gated.\n\nShared packages contain identity, session mechanics, and content contracts. Admin and Portfolio do not import each other’s screens. See [the CMS walkthrough](/blog/portfolio-cms-with-one-source-of-truth) for the editorial flow.", "next_improvement": "Add preview and revision comparison before publishing, keeping publication an explicit choice rather than an autosave side effect."}'::jsonb,
  updated_at = now()
WHERE slug = 'admin';
--> statement-breakpoint
UPDATE portfolio.work SET
  contribution = 'Integrated Supabase Auth and built the shared session, safe-return, account-provisioning, and logout boundaries.',
  case_study = '{"outcome": "The products have one account-entry and recovery destination while retaining their own authorization rules. Supabase remains the identity provider; Drizzle owns application profile data and provisioning transactions. The [migration article](/blog/moving-four-apps-to-drizzle) explains how those responsibilities were separated.", "problem": "Portfolio, Studio, Admin, and Auth need coherent identity behavior without each inventing its own cookie handling, callback rules, return URLs, recovery logic, MFA checks, provider controls, and logout semantics.", "security": "PKCE OAuth, SSR session cookies, allowlisted return origins, MFA assurance checks, provider controls, explicit logout scopes, and database row-level security keep authentication and authorization boundaries separate and reviewable.", "solution": "The account journey starts in a dedicated application: sign-in, recovery, MFA, profile and provider management, then a validated return to the requesting product. I integrated Supabase Auth and built the shared SSR session, safe-return and logout contracts consumed by Studio and Admin.", "decisions": [{"title": "Keep one interactive entry owner", "detail": "Studio and Admin redirect to Auth for sign-in, recovery, and MFA. Compatibility callbacks can finish an existing link without becoming another login implementation."}, {"title": "Validate return destinations", "detail": "Return paths and configured application origins are checked so callback and logout convenience cannot become an open redirect."}, {"title": "Separate a session from product access", "detail": "The shared session establishes identity. Each product still enforces live membership, capability, and resource checks."}], "tradeoffs": "Shared cookies and callbacks require coordination across hosts. Provisioning on first verified app use removes the custom signup trigger, but dashboard-created accounts do not acquire application records until that first request.", "architecture": "Supabase Auth provides identities, sessions, and provider operations. Auth owns the interactive sign-in, recovery, MFA, profile, and connected-provider screens. Shared SSR cookie and return-destination contracts connect it to Studio and Admin.\n\nApplication profile reads and writes use Drizzle. A verified first app request provisions a missing IAM profile and Auth membership through conflict-safe inserts; it does not overwrite existing records or reactivate revoked access.", "next_improvement": "Continue regression coverage for recovery, MFA, logout, revoked access, and first-request provisioning, and measure sign-in latency separately from destination-page rendering."}'::jsonb,
  updated_at = now()
WHERE slug = 'auth';
--> statement-breakpoint
INSERT INTO portfolio.blog_posts (
  title, slug, excerpt, content, cover_image, tags, is_visible, is_published, published_at
) VALUES (
  'Moving Four Apps to Drizzle: Queries, Permissions, Migrations, and Performance',
  'moving-four-apps-to-drizzle',
  'How I moved Portfolio, Studio, Admin, and Auth to Drizzle while preserving APIs and permissions—and why fewer round trips and regional placement mattered alongside the ORM.',
  'My portfolio, Studio, Admin, and Auth started with Supabase-backed data access. As the products grew, application behavior spread across route handlers, RPC calls, database functions, triggers, and a separate SQL migration history. A change to a workflow could require following several of those layers before I could explain what it did or who could run it.

I moved application queries and business transactions to Drizzle, then made it the owner of new migrations. Supabase still hosts PostgreSQL and provides Auth, Storage, and Realtime. The migration changed how the applications reach and evolve their data, while preserving their public API contracts and permissions.

## Why I wanted one place to follow the logic

The four applications have different responsibilities. [Portfolio](/work/portfolio) reads published editorial content. [Admin](/work/admin) edits it and manages access. [Auth](/work/auth) owns account entry and security. [Studio](/work/studio) includes file management, games, and private workspaces.

The difficult part was not writing a simple SELECT. It was understanding a complete operation: which identity was trusted, which permission was checked, which records changed together, and which database routine had to be deployed before the application could work.

I wanted those business operations beside the product code, with a shared, typed schema and a migration path I could test. Drizzle gave me a TypeScript SQL layer without requiring me to hide PostgreSQL. I still use explicit SQL where locking, policy expressions, or a precise query shape make that clearer.

## What Drizzle owns now

- Application-table queries across all four apps.
- Product-owned transactions for operations such as file metadata changes, game actions, CMS writes, and account provisioning.
- Maintained definitions for application tables, constraints, indexes, and row-level security policies.
- Generation and application of new migrations, including reviewed SQL for grants and platform policies.

Supabase still owns the hosted database, identity-provider operations, file objects, and Realtime subscriptions. A file upload illustrates the boundary: Drizzle handles application metadata and permissions; Supabase Storage handles the object. Those systems do not share one PostgreSQL transaction, so the file API still needs failure handling and compensation.

I removed custom **application** database functions and triggers. That does not mean removing Supabase-managed routines or replacing PostgreSQL''s built-in functions. It also does not mean removing database authorization: RLS, native constraints, and caller-filtered permission views remain in the database.

## The browser contract stayed the same

Browsers still use the existing API routes and Server Actions. Product modules own validation, response shapes, cache behavior, and authorization. A shared server-only database package owns connections, schema definitions, and transaction mechanics.

The migration did not turn Drizzle into a browser database client. Each app has its own restricted server credential. None of those application logins owns the tables or has BYPASSRLS privileges. The operator credential used for migrations is separate from runtime credentials.

For a private request, the server verifies the session token before opening the product transaction. Identity claims and the effective database role are scoped to that transaction. Ordinary user queries run under the authenticated role; selected backend commands use narrowly granted application roles with their own policies. Public Portfolio content reads run as anonymous even when an administrator visits the site.

That distinction matters: a successful login is not permission to edit content, manage another user''s access, or change another player''s game.

## Moving a game action out of an RPC

A game action is more than an insert. The server needs to check that the actor belongs to an active session, that the move sequence is valid, and that any next-turn or winner references belong to the same game.

The Drizzle transaction locks the session row before reading and changing that state. It checks the actor and live capability, validates participation and sequence, writes the move, and updates the session and any result together. A failure rolls back the operation.

The important replacement for the RPC was therefore a **transaction with the same invariants**, not a series of independent queries. Moving code into TypeScript would have been a regression if two concurrent moves could both pass validation against the same old state.

Removing triggers required the same care. Validation and related writes moved into product transactions, while native database constraints retained the invariants they can enforce. Direct browser mutation grants were revoked where they would bypass the new transaction path.

## Provisioning without a signup trigger

The old account-creation trigger also went away. A first verified application request now provisions a missing profile and Auth membership using conflict-safe inserts. It does not overwrite an existing profile or reactivate revoked access.

This is a deliberate behavior change at the provisioning boundary: an account created only in the Supabase dashboard remains unprovisioned until its first verified app request. Authentication still belongs to Supabase; application membership belongs to the application''s data model.

## Performance: the ORM was only one part

The migration happened alongside performance work, but I cannot honestly assign all of the improvement to Drizzle. I did not run a controlled benchmark that isolated the ORM from the other changes.

One concrete problem was geography. Admin functions were running in Vercel''s US region while the database was in Mumbai. Repeated auth checks and database round trips made a single page wait on several cross-region requests. All four applications now target Vercel''s Mumbai region, close to the database.

I also reduced repeated auth work and consolidated related database reads. For example, Portfolio''s editorial loader assembles its public content through a single SQL statement with explicit selected fields. Request-scoped reuse avoids repeating work within a request without turning live permissions into an indefinitely cached decision.

The database adapter uses lazy, process-scoped pools bounded to one connection by default, with prepared statements disabled for transaction-pooler compatibility. TLS certificate and hostname verification stay enabled. Pooling limits connection pressure; it does not make an inefficient query fast.

The apps felt noticeably faster after the combined changes. I am not publishing a percentage because the evidence does not isolate each cause. The lesson I took from this work is to inspect the whole request path: authentication, query count, connection setup, network distance, and rendering. Changing an ORM alone does not remove those costs.

## One migration queue, with the old history preserved

Drizzle now owns new migrations. I kept the old Supabase migration files as an immutable historical baseline instead of deleting them or replaying them through a second runner.

The workflow in this repository is:

```bash
# Edit the maintained schema, then generate and review SQL.
pnpm db:generate descriptive_change_name
pnpm db:schema:check

# Inspect local/remote history before applying the reviewed queue.
pnpm db:migrations:check
pnpm db:migrations:apply
```

These are repository scripts, not universal Drizzle commands. SQL-only changes use `pnpm db:generate --custom descriptive_change_name` and the same review and apply path.

The runner checks immutable migration hashes and ordering, takes a transaction advisory lock, and runs the Drizzle migrator inside the transaction. Failed batches roll back; concurrent applies serialize. Vercel builds do not apply database migrations, and application runtime credentials cannot run them.

Deployment order mattered during retirement: add the required permissions, deploy the replacement application paths, then remove the old routines. Rolling application code back after retirement would require a reviewed forward migration restoring its dependencies first.

## What I tested

The repository has disposable PostgreSQL checks for migration replay, atomic failure, concurrent applies, immutable history, and schema reconstruction. Workflow tests exercise permissions and transaction behavior with the custom application functions removed. Separate checks cover first-request provisioning, revocation, and native constraints.

A database-transport check prevents new application Data API calls or custom function calls from quietly reintroducing the previous architecture. Type checks, application tests, builds, and deployed workflow checks cover the surrounding contracts.

These checks serve different purposes. A successful build does not prove isolation between users. A fast local query does not prove a fast deployed sign-in. A migration that succeeds on an empty database does not prove it preserves an existing installation.

## What became easier—and what I now maintain

I can follow a business operation from its API handler into a typed product transaction, and review schema and policy changes in one migration queue. The apps retain their boundaries instead of sharing one unrestricted database client.

The cost is explicit responsibility. Application transactions must preserve locking, validation, and authorization. Storage operations still need compensation. Migrations still need review. Drizzle makes the code easier for me to inspect; it does not choose those guarantees for me.

For this project, that was the reason to migrate: clearer ownership of data access and business behavior, with performance improvements measured across the request path rather than credited to a library name.
',
  NULL,
  ARRAY['Drizzle', 'PostgreSQL', 'Supabase', 'Next.js', 'Performance']::text[],
  true,
  true,
  now()
);
