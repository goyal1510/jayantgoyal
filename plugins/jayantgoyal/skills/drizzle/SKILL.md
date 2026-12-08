---
name: drizzle
description: Explain and plan the jayantgoyal database and Drizzle setup, restricted app credentials, TLS and pooling, schema generation, migration history, disposable local PostgreSQL checks, and authorized hosted operations. Use for database onboarding and Drizzle workflow questions in this repository.
---

# Database And Drizzle Setup

Start with [source access and evidence](../jayantgoyal/references/source-access.md).
Read `docs/shared-systems/data/drizzle.md`, the data README and ownership guide,
`AGENTS.md`, root and owning app manifests, `drizzle.config.ts`,
`.env.database.example`, and only the relevant owning client's `.env.example`.
Read maintained scripts before advising exact commands. Never read secret files
just to explain setup. Public source reading needs no database connection.

## Choose the setup target

Distinguish learning the architecture, offline schema authoring, disposable local
PostgreSQL verification, connecting an authorized app to the canonical hosted
project, and bootstrapping a separate project. Do not treat these as one setup.

The repository's operator scripts are pinned to its canonical hosted project;
read `scripts/database/linked.ts` and `operator.ts` to verify the target guards.
Public source access does not grant database access. A contributor's separate
Supabase project needs a reviewed configuration/baseline adaptation; these
commands do not provision an arbitrary fresh project automatically. Do not remove
project checks or point users at the canonical database merely to make setup work.

## What Drizzle and Supabase each own

Drizzle is the server SQL layer and authoring source for application tables,
constraints, indexes and RLS. Supabase supplies PostgreSQL, Auth, Storage,
Realtime and managed platform behavior. Product queries/transactions and API
projections remain product-owned; shared connection/identity mechanics live in
`packages/integrations/database/src` and `packages/web/auth`.

| Concern                                               | Inspect                                                                                             |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Schema and RLS definitions                            | `packages/integrations/database/src/schema` and its index exports                                   |
| Generator configuration                               | `drizzle.config.ts`, `scripts/database/generate.ts`, `schema-state.ts` in the same script directory |
| New migration queue/checkpoints                       | `drizzle/*.sql`, `drizzle/meta`, and immutable history metadata                                     |
| History validation and locked application             | `scripts/database/migrate.ts`, `migrations.ts`, `linked.ts`, `operator.ts`                          |
| Runtime connection, TLS, pooling and request identity | Database client/authorization/RLS modules and `packages/web/auth` callers                           |
| Restricted credential provisioning                    | `scripts/database/provision.ts`                                                                     |
| Disposable database reconstruction                    | `scripts/database/local-postgres.ts` and owning verify scripts                                      |
| Recorded deployed schemas                             | `supabase/schemas` (outputs, not the authoring surface)                                             |

`supabase/migrations` is frozen legacy history. Do not replay it as the active
queue, edit an applied migration, or reintroduce custom application functions or
triggers. Current policy expressions, grants and schema filters are distinct
from API exposure and from assigning IAM capabilities.

## Runtime environment and credentials

Explain variable names and ownership without displaying values:

- Each client has its own server-only `APP_DATABASE_URL` and restricted login:
  `jg_portfolio`, `jg_studio`, `jg_admin`, or `jg_auth`. These are not owner,
  superuser, BYPASSRLS or service-role logins. Do not share one app's URL with all
  clients. Existing public Supabase/session variables remain required.
- Optional `APP_DATABASE_CA_PEM` is certificate text, not a filesystem path.
  Hosted TLS verifies hostname/chain with the adapter's bundled Supabase CA;
  do not disable TLS verification to resolve errors.
- Runtime pools use transaction-pooler-compatible settings, including
  `prepare: false`; verify the current bounded pool defaults in source.
  Request identity, role and claims are transaction-local and must not leak
  when a pooled connection is reused.
- Root `.env.database.local`, modeled by `.env.database.example`, is operator-only
  tooling input: `DATABASE_URL` and optional `DATABASE_CA_FILE`. It is not an app
  env file and must not be copied into app deployments or the plugin package.

For an authorized operator onboarding a new canonical app login, explain
`pnpm db:credentials:provision <portfolio|studio|admin|auth>` only after verifying
its prerequisites: restricted role migration already applied, correct canonical
operator connection and exact session-pooler endpoint. The command changes a
hosted role password and writes the app's ignored owner-readable env file;
it is a remote mutation, not a harmless local setup check. It refuses existing
configured credentials and is not a rotation command. Do not run it unasked.

Hosting setup is per app/project/environment. `APP_DATABASE_URL` goes into that
app's server secret manager; the root owner URL stays with operator tooling.
Local env files do not configure Vercel automatically. No credential belongs in
a public prompt, source URL, command argument, terminal log or client bundle.

## Command map and side effects

Verify these commands against the selected commit before use. Present only the
rows relevant to the user's target, clearly distinguishing their effects.

| Command                                             | Purpose and effect                                                                                   |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `pnpm db:generate descriptive_change_name`          | Offline generation after editing maintained definitions; writes SQL, journal and checkpoints locally |
| `pnpm db:generate --custom descriptive_change_name` | Creates the reviewed SQL-only migration for grants/platform objects; refuses pending schema drift    |
| `pnpm db:schema:check`                              | Offline schema/checkpoint consistency check                                                          |
| `pnpm db:orm:check`                                 | Default disposable-local catalog/schema verification, not a hosted check                             |
| `pnpm test:db:schema:local`                         | Disposable PostgreSQL schema/constraint verification                                                 |
| `pnpm test:db:orm:local`                            | Disposable-local ORM and isolation tests                                                             |
| `pnpm test:db:policies:local`                       | Disposable-local policy validation                                                                   |
| `pnpm test:db:workflows:local`                      | Local product transaction/workflow validation                                                        |
| `pnpm test:db:migrations:local`                     | Local baseline and ordered migration replay checks                                                   |
| `pnpm db:migrations:check`                          | Connects to the guarded hosted project to inspect immutable history/pending state                    |
| `pnpm db:migrations:apply`                          | Authorized hosted migration mutation under the runner's transaction/advisory lock                    |
| `pnpm db:orm:check --linked`                        | Reads hosted catalog metadata via the linked project                                                 |
| `pnpm test:db:read-only:linked`                     | Hosted read-only smoke validation; still requires authorized credentials/target                      |
| `pnpm test:db:linked`                               | Writes remote test records; requires explicit authorization                                          |

Local database checks need the PostgreSQL binaries documented by the harness;
`ORM_TEST_POSTGRES_BIN` can select their directory where supported. Verify current
requirements from `local-postgres.ts`; some workflow harnesses have their own
configuration. Use the machine's resource queue for heavy tests/builds/installs.

Do not recommend `supabase db reset` over the retained historical migrations as a
fresh-setup shortcut: the documented legacy baseline is not reset-safe. Use the
repository's disposable reconstruction/migration verification harness. Do not
run `drizzle-kit push`, a parallel Supabase apply, or direct hosted DDL to bypass
reviewed history. The runner owns transaction boundaries; migrations do not add
their own `BEGIN`/`COMMIT`.

## Schema-change explanation and implementation

For guidance, show the sequence without silently executing it: edit maintained
schema, generate, review SQL/grants/backfills/locks and deployment ordering,
check local consistency, validate the exact change on disposable PostgreSQL,
inspect linked history, obtain task authorization for hosted mutation, apply
through the locked runner, refresh/review affected canonical snapshots and docs,
and validate consuming contracts. A new platform/grants change uses the same
Drizzle queue. Owner schema is selected explicitly.

For a connection problem distinguish missing variable, wrong app/owner role,
wrong project/endpoint, TLS trust, unsupported pooling/prepared statements,
unapplied migration, missing grants, RLS/capability denial and identity-context
failure. Reuse redacted errors and verified configuration contracts; never print
URLs/passwords or weaken grants/RLS/TLS as a workaround.

Return a source-linked setup checklist matched to the requested target, variable
names/owners, exact commands with side effects, prerequisites and current blockers.
Reading guidance grants no database access. Actual setup changes need a writable
checkout and the user's scope; hosted provisioning, migration application,
linked writes, credential rotation and deployment are distinct operations.
