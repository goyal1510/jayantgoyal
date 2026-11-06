# Drizzle and Supabase

Drizzle is the server SQL layer and the authoring source for application tables
and RLS policies. Supabase hosts PostgreSQL and continues to own Auth, Storage,
Realtime, and the Data API. Drizzle generates and applies all new database
migrations, including reviewed SQL for grants and platform policies.

## Ownership

| Concern                                                                                              | Authoritative source                                                                            |
| ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Columns, defaults, primary/unique keys, application foreign keys, checks, indexes                    | `packages/integrations/database/src/schema`                                                     |
| RLS enabled state and application-table policies                                                     | The same Drizzle definitions, using `enableRLS()` and `pgPolicy()`                              |
| Query relationships                                                                                  | Drizzle `relations()`; foreign keys separately enforce integrity                                |
| Grants, database roles, references to managed `auth.users`, Storage policies, publication membership | Reviewed forward SQL migrations                                                                 |
| Applied database versions                                                                            | `drizzle.__drizzle_migrations` for new changes; frozen Supabase history for the baseline        |
| Deployed schema inventory and disposable local reconstruction                                        | Refreshed `supabase/schemas/*.sql` snapshots; these are outputs, not a second authoring surface |
| Users and sessions                                                                                   | Supabase Auth                                                                                   |
| Product membership, capabilities and role assignments                                                | Existing IAM tables and authorized IAM operations                                               |

The maintained schema covers all 49 application tables and 421 columns in
`iam`, `studio`, and `portfolio`. `foundation` and `iam_private` are empty private
legacy namespaces. No custom application SQL functions or triggers remain.
Schema filters do not set API exposure or permissions.

Drizzle policy expressions query caller-filtered IAM permission views. Defining a
policy does not assign a user a capability. IAM membership, capability and
resource ownership checks continue to be evaluated in PostgreSQL.

## Application structure

Product data modules own their queries and API projections. The database package
owns connection mechanics, maintained definitions and SQL composition; it does
not import product or web code. `@jayantgoyal/web-auth/database` verifies web
sessions and supplies the request-scoped transaction.

| Product   | Drizzle consumers                                                                                                   |
| --------- | ------------------------------------------------------------------------------------------------------------------- |
| Portfolio | Editorial content, published Blog reads and contact rate limiting                                                   |
| Admin     | Portfolio/Blog CRUD, overview/workspaces, presentation, category relations and IAM commands                         |
| Auth      | Account profile/security/layout reads, profile metadata writes and callback profile synchronization                 |
| Studio    | Preferences, Finance/export, Scratchpad atomic commands, games, file metadata, terms, tool usage and typing results |

API URLs, methods, request validation, response projections, cache tags and
permissions remain product-owned. Browsers still call the existing API routes
and Server Actions. The database credential never reaches the browser.

All application table queries and business commands use the server-only Drizzle
boundary. Supabase remains responsible for Auth/session/provider APIs, Storage
object operations, and Realtime subscriptions. File metadata queries use Drizzle;
the surrounding Storage compensation flow stays in the owning file API.

The shared server `data` module binds allowlisted schema tables/columns and product transaction
arguments through Drizzle. It preserves the existing result envelopes
and JSON numeric representation. Product routes retain their validation and
response projections. `check:database-transport` prevents new application
Supabase Data API calls and custom application function calls. Business commands,
validation and first-request account provisioning use product-owned Drizzle
transactions. Direct browser mutations on trigger-dependent Studio tables are
revoked so callers cannot bypass those transaction checks. Supabase-managed
Auth, Storage and Realtime functions remain platform-owned.

Rolling back to application code that depends on retired routines or triggers
requires a reviewed forward migration restoring those dependencies first.

## Request identity and restricted connections

Each application uses its own login: `jg_portfolio`, `jg_studio`, `jg_admin`, or
`jg_auth`. They do not own tables, inherit object privileges, have superuser or
BYPASSRLS privileges, or belong to `service_role`. Portfolio can assume `anon`;
the other applications can assume `authenticated`.

Private requests follow this sequence:

1. Obtain the session token from the existing Supabase SSR request client.
2. Verify that exact token with live `getUser(token)` and verified
   `getClaims(token)`. Require matching subjects, the `authenticated` role and
   an unexpired token. Proxy headers and request/body IDs cannot establish SQL
   identity. Signed assurance and session claims are retained. Concurrent checks
   for the same client/token share only their in-flight verification; success and
   failure results are removed immediately, and later operations verify again.
3. Start a transaction using the owning application's restricted credential.
4. Check the live connection role and install transaction-local JWT claims,
   statement timeout and lock timeout in one SQL call. Reject unsafe logins before
   application data access. Provision missing identity records under the restricted
   app role, then use `SET LOCAL ROLE authenticated` for ordinary user queries.
5. Execute the product query under RLS and live IAM state.
6. Commit or roll back. Role and claims disappear before pool reuse.

Public Portfolio row queries always run as `anon`, even with an administrator's
browser cookie. Experience aggregation uses a separate backend transaction with
column-only access to career dates and the inclusion flag; it returns only a total.
Contact abuse counters use the same restricted Portfolio role. Ordinary traffic never uses the owner or service role. Admin's
existing elevated platform commands retain live capability checks before
creating a service-role client.

Game server operations and privileged Admin database commands use the owning
login directly inside a verified-identity transaction. These logins receive only
explicit table/function grants. Their table policies check live games or Admin
capabilities; browser `authenticated`/`anon` roles receive no additional grants.
Command actor parameters must match the verified subject. No application login
owns tables, bypasses RLS, or can assume `service_role` or another app's login.

The database login is a trusted backend credential: its role membership permits
assuming authenticated request contexts. Protect it like an application secret;
RLS does not make a stolen backend credential safe.

Pools are lazy, process-scoped, bounded to one connection by default, and use
`prepare: false` for Supavisor transaction pooling. Hosted TLS verifies the chain
and hostname. The public Supabase Root 2021 CA is bundled for Supabase database
hosts, with its source, fingerprint and expiry in `src/supabase-ca.ts`. Override
it with reviewed `APP_DATABASE_CA_PEM` when necessary; never disable verification.

## Provision an application's credential

Use the pinned Node/pnpm versions and the personal Supabase CLI login. The
canonical project is `jayantgoyal` (`orwfvyditlguqvxvztkw`). The restricted-login
migration must already be applied through `pnpm db:migrations:apply`.

```bash
pnpm db:credentials:provision portfolio
pnpm db:credentials:provision studio
pnpm db:credentials:provision admin
pnpm db:credentials:provision auth
```

Each invocation reads the updated operator `DATABASE_URL` from root
`.env.database.local`, checks that it targets the personal project, and uses it
to set a random 256-bit password for one new restricted login. Use the exact
session-pooler hostname in the root URL when provisioning. The app receives its
own role/password on port 6543, written only to its ignored, owner-readable
`.env.local`. No secret is printed or passed as a command argument.

The command refuses to overwrite an existing configured URL or reset a role
that already has a password, even when the local file is missing. Rotation is a
separate operator operation: generate a new role password, update that app's
local/deployed secret, redeploy/restart its processes, and close old pools.
A PostgreSQL role password is different from an anon key, API service-role key
or CLI token. Do not reset the shared owner password to provision an app.

For deployment, add each app's own `APP_DATABASE_URL` to that app's server-only
hosting environment before deploying this code. Copy secrets through the
hosting secret manager, never a PR, terminal output or chat. The local
provisioning command does not update Vercel settings or deploy applications.
Existing Supabase HTTP/session variables remain required.

On Vercel, configure `APP_DATABASE_URL` separately for each app project and
intended deployment environment, then redeploy. Vercel does not load your local
`.env.database.local` or app `.env.local` files. The Supabase CA is bundled in
the server adapter; no Downloads path or `DATABASE_CA_FILE` is needed on Vercel.
An optional `APP_DATABASE_CA_PEM` override must contain the certificate text,
never a filesystem path. The root owner credential stays local to operator
tooling and must not be added to the app projects.

## Evolve the database

For a table, constraint, index or application RLS policy:

```bash
# Edit the maintained TypeScript definition, then:
pnpm db:generate descriptive_change_name
pnpm db:schema:check
# Review the generated drizzle/<sequence>_<name>.sql.
# Add coordinated SQL-only grants/platform changes as needed.
# Validate the exact migration on disposable local PostgreSQL before hosted apply.
pnpm db:migrations:check
pnpm db:migrations:apply
```

`db:generate` runs offline and compares maintained definitions against the latest
`drizzle/meta/*_snapshot.json`. It creates SQL under `drizzle/` and updates the
Kit-compatible journal. Review SQL, locks, backfills and deployment ordering.
New exposed tables need explicit grants and policies; generation does not
choose access for you.

For SQL-only changes (grants, Storage policies or
Realtime publication membership):

```bash
pnpm db:generate --custom descriptive_change_name
# Write reviewed SQL into the new drizzle/*.sql file.
pnpm db:migrations:check
pnpm db:migrations:apply
```

Do not add `BEGIN`/`COMMIT` to migration files: the runner owns the transaction.
Do not run `drizzle-kit push` or a separate Supabase migration apply.

The first Drizzle migration is a no-op baseline for this existing database.
The runner checks the exact frozen Supabase version history and the existing
49-table baseline before initializing its ledger. It never replays the old SQL.
`drizzle/legacy-history.json` freezes every old migration filename and hash;
`supabase/migrations` is retained unchanged for provenance. It is no longer an
active migration queue. The runner checks every applied Drizzle hash and
ordering, takes a transaction advisory lock, and uses Drizzle's migrator inside
that transaction. Failed batches roll back, and concurrent deployments serialize.
The immutable `drizzle/baseline` schema fixtures reconstruct the pre-handover
application database for full migration replay tests. Their hashes are checked
before use. Current-runtime tests separately reconstruct canonical snapshots.
These application-only fixtures do not bootstrap an empty Supabase project or
replace its managed Auth/Storage schemas.

Deploy additive permissions first, deploy the matching application code, and
only then apply migrations removing obsolete functions. Database migrations
are operator tasks, not Vercel build hooks. App runtime credentials cannot
apply migrations.

Refresh affected canonical SQL snapshots after a hosted apply. For pending
changes, validate the proposed SQL against a disposable database reconstructed
from the deployed snapshots before refreshing them. Do not replace hosted
snapshots with synthetic local test dumps. Historical migration replay from
zero remains unsupported because the oldest retained migration assumes
predecessor objects.

## Verification

```bash
pnpm db:schema:check
pnpm test:db:schema:local
pnpm db:orm:check
pnpm db:orm:check --linked
pnpm test:db:orm:local
pnpm test:db:policies:local
pnpm test:db:workflows:local
pnpm test:db:performance:local
pnpm test:db:remaining:local --benchmark
pnpm test:db:migrations:local
pnpm test:db:read-only:linked
```

Local checks discover Homebrew PostgreSQL 17 or common Linux installations;
`ORM_TEST_POSTGRES_BIN` can override the binary directory. They never use a
hosted URL. `test:db:schema:local` rebuilds maintained DDL in disposable
PostgreSQL and compares PostgreSQL's catalog for columns, keys, checks, indexes,
RLS enabled state and policies. It also generates, applies and queries a
representative additive change locally. Platform references and SQL-only objects
remain outside Drizzle generation.

`test:db:workflows:local` invokes real data modules from all four applications
with synthetic Auth responses and real restricted SQL roles. It checks CRUD,
relations, public/draft filtering, ownership, live IAM revocation, denied users,
rollback and pooled identity reset. These fixtures are not a Supabase Auth
server; exact-token verification failures are covered separately by unit tests.

The performance command uses 40 warmed samples on the same disposable database
and pool settings. It compares old independent query structures with the new
combined SQL, including transaction/role/claims overhead. It excludes Auth/HTTP
network latency, hosted pooler latency, CDN caching and browser rendering, so it
must not be reported as production response time.

`db:orm:check --linked` uses an isolated CLI link and reads column metadata
only. `test:db:read-only:linked` checks the four restricted logins, denies
service-role assumption, and reads real public Portfolio content. It does not
write hosted application records. `test:db:linked` remains a separate remote
write test requiring explicit authorization.

.env.database.local is the operator-only source for administrative credentials.
The apps never load that owner password. Operator metadata access uses root `.env.database.local`, copied
from `.env.database.example`, with `DATABASE_URL` and an optional
`DATABASE_CA_FILE`. These values are not shared application secrets.

## Drizzle authorization and integrity

Caller-filtered IAM views provide live product access, capabilities and game
participation to maintained Drizzle RLS policies. These security-barrier views
use the owner's read privileges to avoid recursive IAM policies; every result
is filtered by the verified caller. The backend-only Admin target lookup
exposes UUIDs only and is not granted to browser roles.

Studio file, finance and Scratchpad mutations use the restricted Studio login
with the same ownership and capability policies. Product transactions validate
MIME types, currency and category relationships, protect board structure, and
maintain file child counts. Native PostgreSQL expressions implement UUIDv7
defaults and JSON/array checks. Drizzle supplies update timestamps.

The verified request transaction provisions missing IAM profiles and Auth
memberships with conflict-safe inserts. Role safety and permissions are checked
on every transaction without a process cache. It never updates an existing profile
or membership and cannot reactivate suspended or revoked access. This also
covers accounts created in the Supabase dashboard on their first app request.

`pnpm test:db:constraints:local` compares native expressions with the frozen
legacy implementations. `pnpm test:db:provisioning:local` checks concurrent
provisioning, partial-record repair, rollback, live login privilege changes, and
revocation. `pnpm test:db:retirement:local` runs product
workflows with custom application functions and their triggers removed and
browser mutation grants revoked in disposable PostgreSQL.

## Runtime diagnostics

The shared transaction wrapper emits `database.transaction` JSON warnings for
failed transactions and successful transactions taking at least 500 ms. Fields
are limited to product, access mode, outcome, duration and a validated SQLSTATE.
SQL, bind values, user IDs, tokens, results and error messages are excluded.
Duration includes pool wait, transaction setup, callback work and commit/rollback;
it excludes the preceding Supabase token verification. Logging failures never
change the transaction result. These filtered logs are diagnostic events, not a
complete latency distribution. See the database latency runbook for triage.

CI runs the seven-workflow local performance benchmark with its 100 ms p95 smoke
budget. This excludes hosted network/Auth latency. Migration replay also rejects
new application functions and triggers, including names outside the retired list,
while retaining provider-owned and extension routines.
