# Commands

## Plugin distribution

| Command               | Responsibility                                             |
| --------------------- | ---------------------------------------------------------- |
| `pnpm plugin:install` | Install this checkout's plugin for the current Codex user  |
| `pnpm plugin:check`   | Validate install flow, resources, links and release inputs |
| `pnpm plugin:package` | Build the submission ZIP under ignored `dist/plugins/`     |

See the [plugin guide](../engineering/jayantgoyal-plugin.md) for installation, workflow details and
source-access requirements.

Run repository commands from the monorepo root unless a page says otherwise.

## Development and build

| Command                                        | Purpose                              |
| ---------------------------------------------- | ------------------------------------ |
| `pnpm install`                                 | Install the frozen workspace graph   |
| `pnpm dev`                                     | Run all client development tasks     |
| `pnpm --filter @jayantgoyal/<product>-web dev` | Run one product web client           |
| `pnpm build`                                   | Build every workspace                |
| `pnpm format`                                  | Format TypeScript and Markdown files |

`<product>` is `portfolio`, `studio`, `admin`, or `auth`. Use the Node release
from `.nvmrc` and the pnpm version from the root `package.json`
`packageManager` field. Each client reads its own ignored `.env.local`.

## Required quality

| Command                     | Purpose                                                         |
| --------------------------- | --------------------------------------------------------------- |
| `pnpm check:architecture`   | Enforce product/package dependency boundaries                   |
| `pnpm check:brand-assets`   | Verify canonical favicon copies                                 |
| `pnpm check:identity`       | Enforce public identity and workspace namespace                 |
| `pnpm check:seo`            | Verify shared metadata and tool-description policy              |
| `pnpm check:service-role`   | Enforce privileged-client and Portfolio boundaries              |
| `pnpm check:source-health`  | Enforce the 500-line limit and 400-line alert                   |
| `pnpm check:dead-code`      | Find unused files, exports, types, and dependencies             |
| `pnpm check:docs`           | Validate central docs structure and links                       |
| `pnpm lint`                 | Run ESLint with zero warnings                                   |
| `pnpm check-types`          | Generate routes and run strict TypeScript checks                |
| `pnpm test`                 | Run all Vitest projects                                         |
| `pnpm test:db:local:studio` | Validate Studio workspace schema in disposable local PostgreSQL |
| `pnpm db:migrations:check`  | Compare linked local/remote migration history                   |

`pnpm test:db:linked` mutates remote test records and is not a normal quality
gate. Run it only with explicit authorization. `pnpm check:bundle-budgets`
performs expensive builds and analysis for bundle-budget work.

## Database schema and runtime

| Command                                   | Purpose                                                                               |
| ----------------------------------------- | ------------------------------------------------------------------------------------- |
| `pnpm db:generate <name>`                 | Generate reviewed Supabase SQL and a Drizzle schema checkpoint offline                |
| `pnpm db:schema:check`                    | Reject uncheckpointed maintained schema changes                                       |
| `pnpm db:credentials:provision <product>` | Provision one new restricted login credential into its owning app's ignored local env |
| `pnpm db:orm:check`                       | Verify mapped columns against deployed snapshots locally                              |
| `pnpm db:orm:check --linked`              | Verify hosted column metadata through an isolated personal-project CLI link           |
| `pnpm test:db:schema:local`               | Round-trip maintained DDL/policies and prove an additive migration locally            |
| `pnpm test:db:orm:local`                  | Verify bigint precision, CRUD, RLS and rollback locally                               |
| `pnpm test:db:workflows:local`            | Exercise real data modules from all four apps under restricted roles                  |
| `pnpm test:db:performance:local`          | Measure migrated SQL workflows against independent-query baselines                    |
| `pnpm test:db:read-only:linked`           | Verify hosted logins and real public content without private reads or test writes     |

`pnpm db:migrations:apply` is the single reviewed hosted apply path. See
[Drizzle and Supabase](../shared-systems/data/drizzle.md) for authoring ownership,
credentials, request identity and verification limits.

## LinkedIn publishing

These commands operate the manual LinkedIn tooling documented in [LinkedIn
publishing operations](../operations/linkedin-publishing.md).

| Command                                                    | Purpose                                           |
| ---------------------------------------------------------- | ------------------------------------------------- |
| `node scripts/linkedin/auth.mjs`                           | Authorize or renew the local LinkedIn token       |
| `node scripts/linkedin/database-auth.mjs`                  | Create a refreshable user session for the ledger  |
| `node scripts/linkedin/manage.mjs plan "Post text"`        | Save private content for later publication        |
| `node scripts/linkedin/manage.mjs queue`                   | List planned, scheduled, and failed records       |
| `node scripts/linkedin/manage.mjs sync`                    | Backfill local published history into Supabase    |
| `node scripts/linkedin/post.mjs "Post text"`               | Publish text and create its durable ledger record |
| `node scripts/linkedin/post.mjs --record <uuid>`           | Publish the exact content in a queued record      |
| `node scripts/linkedin/manage.mjs list`                    | List published-history indices                    |
| `node scripts/linkedin/manage.mjs edit <index> "New text"` | Delete, replace, and retain both records          |
| `node scripts/linkedin/manage.mjs delete <index>`          | Delete remotely and retain the ledger record      |

The post command publishes immediately. A scheduled ledger row is planning
metadata, not an automatic job. The management `edit` command is a
delete-and-repost operation, so it changes the post URL and loses existing
reactions and comments while retaining both database records.

`pnpm check:database-transport` rejects application Supabase Data API calls.
`pnpm test:db:remaining:local` verifies game/file/atomic-command and restricted
backend boundaries in disposable PostgreSQL. It never writes hosted data.
