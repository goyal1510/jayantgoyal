# Codex Cloud setup

Use one Codex Cloud environment for this monorepo. All current clients share a
single Node/pnpm lockfile and can run their ordinary quality checks without a
database, queue, Docker daemon, private network, or external provider.

## Cloud environment settings

Enter these values when creating the environment:

| Setting               | Value                                     |
| --------------------- | ----------------------------------------- |
| Repository            | `goyal1510/jayantgoyal`                   |
| Container image       | `universal`                               |
| Node.js               | 22                                        |
| Package manager       | pnpm 10.32.1 (pinned by `packageManager`) |
| Container caching     | On                                        |
| Setup mode            | Manual                                    |
| Setup script          | `bash scripts/codex-cloud/setup.sh`       |
| Maintenance script    | `bash scripts/codex-cloud/maintenance.sh` |
| Agent internet access | Off                                       |
| Environment variables | None for the baseline environment         |
| Secrets               | None for the baseline environment         |

The existing Codex Cloud settings surface exposes separate setup and
maintenance fields. Newer published-environment surfaces may instead preserve
dependency caches during repository refresh and expose installation plus a
Start skill. In that surface, use the setup command as the install script and
instruct the Start skill to run the maintenance command after a branch or
lockfile change before starting only the requested client.

The setup and maintenance scripts are idempotent. They require Node 22 or newer,
activate the repository-pinned pnpm version through Corepack when necessary,
run `pnpm install --frozen-lockfile --prefer-offline`, and generate Next.js
route types for all four clients. They do not run builds, lint, type checking,
tests, Supabase, or provider operations.

## Configuration inventory

No environment variables are required for dependency installation, route-type
generation, lint, strict type checking, or unit tests. Safe non-sensitive
values can be supplied as direct environment variables only when a running
client needs them:

- `NEXT_PUBLIC_AUTH_SESSION_MODE=platform`
- `NEXT_PUBLIC_AUTH_COOKIE_DOMAIN` (normally empty)
- `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_PORTFOLIO_URL`,
  `NEXT_PUBLIC_STUDIO_URL`, `NEXT_PUBLIC_ADMIN_URL`, and
  `NEXT_PUBLIC_AUTH_URL` using the localhost values in each app's
  `.env.example`
- `NEXT_PUBLIC_AUTH_RETURN_ORIGINS` (normally empty)
- `RESEND_FROM_EMAIL`, `CLOUDFLARE_ZONE_ID`, `CLOUDFLARE_ACCOUNT_ID`,
  `CLOUDFLARE_WEB_ANALYTICS_SITE_TAG`, `VERCEL_TEAM_ID`,
  `VERCEL_PROJECT_ID_STUDIO`, and `VERCEL_PROJECT_ID_ADMIN` only for the
  matching integration

Public or browser-delivered provider configuration is still credential-like
and should be supplied only for tasks that exercise it:

- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Portfolio,
  Studio, Admin, and Auth runtime access
- `NEXT_PUBLIC_OPENWEATHER_API_KEY`: Studio weather client

Credentials needed by running application or provider tests are:

- `SUPABASE_SERVICE_ROLE_KEY`: Studio/Admin privileged server paths only
- `CONTACT_RATE_LIMIT_SECRET`: Portfolio contact rate limiting
- `WORDLE_SEED_SECRET`: Studio online Wordle
- `GITHUB_TOKEN`: Portfolio/Studio live GitHub requests
- `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_API_TOKEN`: Portfolio analytics
- `RESEND_API_KEY`: Portfolio contact delivery
- `GOOGLE_RESUME_DOCUMENT_ID`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`, and
  `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`: Portfolio Google Drive export
- `VERCEL_TOKEN`: Admin deployment operations
- `LINKEDIN_CLIENT_ID` and `LINKEDIN_CLIENT_SECRET`: manual LinkedIn tooling
- `DATABASE_TEST_SUPABASE_URL`, `DATABASE_TEST_ANON_KEY`, and
  `DATABASE_TEST_SERVICE_ROLE_KEY`: explicitly authorized remote database
  boundary tests
- `SUPABASE_PROJECT_REF`: optional read-only migration-history comparison;
  the Supabase CLI also needs its own authenticated session

Use the app-specific `.env.example` files and root `.env.test.example` as the
secret-free contracts. Do not copy local `.env` or `.env.local` files into the
environment, add real values to generated files, or give every app the union
of all credentials.

## Secrets and network access

The current published-environment model makes direct environment variables
available to programs during tasks. Network secrets instead give programs a
placeholder and substitute the real value through the HTTPS proxy for
configured domains.

The existing setup/maintenance UI uses the legacy secret model: values entered
under Secrets are available to setup scripts and removed before the agent
phase. Do not put a runtime or test credential there and expect application or
test code to read it. The baseline environment therefore configures no
secrets. If the account moves to the newer environment UI, prefer network
secrets for credentials that are only forwarded to one HTTPS provider.

Prefer network secrets for credentials that are only forwarded to one HTTPS
provider. Use these additional domains only for a task that needs the provider:

| Domain                                        | Variables or operation                            |
| --------------------------------------------- | ------------------------------------------------- |
| `orwfvyditlguqvxvztkw.supabase.co`            | Supabase application and linked boundary requests |
| `api.supabase.com`                            | Supabase CLI management API when required         |
| `api.github.com`                              | `GITHUB_TOKEN` provider checks                    |
| `api.cloudflare.com`                          | Cloudflare analytics tokens                       |
| `api.resend.com`                              | `RESEND_API_KEY`                                  |
| `api.openweathermap.org`                      | Studio weather API key                            |
| `api.vercel.com`                              | `VERCEL_TOKEN`                                    |
| `oauth2.googleapis.com`, `www.googleapis.com` | Google service-account export                     |
| `www.linkedin.com`, `api.linkedin.com`        | LinkedIn OAuth and publishing                     |

`GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`, `CONTACT_RATE_LIMIT_SECRET`, and
`WORDLE_SEED_SECRET` are consumed locally and cannot be protected by proxy
substitution. Put them in a personal direct variable only for a narrowly scoped
task, then remove them. Never add production credentials merely to make a build
pass.

## Services and test strategy

The default environment starts no services. Vitest uses mocks and inline test
configuration; lint and type generation are local. The repository has no
runtime queue service. Supabase is the only database/service platform, and its
checked-in migration history cannot currently bootstrap a fresh local stack
from zero. Do not assume Docker support or run `supabase start` during setup.

For normal work, validate application logic with unit/contract tests and schema
snapshots. For database changes, use a separately authorized disposable test
resource reconstructed from the canonical snapshots. The linked boundary suite
writes temporary hosted records and is never a default Cloud check. Provider
tests must stay mocked unless the task explicitly requests a live integration
check and supplies a dedicated test credential.

Private native database connections and SSH are not part of this setup. Codex
Cloud's documented VPN path supports HTTP/HTTPS services but not native database
protocols, so use the public Supabase HTTPS APIs for an authorized integration
test.

## Validation and first Cloud task

After publishing, start a new Cloud task with:

> Run `bash scripts/codex-cloud/maintenance.sh`, then run
> `pnpm check:architecture`, `pnpm --filter @jayantgoyal/web-auth check-types`,
> and `pnpm exec vitest run packages/web/auth/src`. Do not use external services
> or add environment files. Report runtime versions and command results without
> making repository changes.

This verifies cached branch maintenance, dependency integrity, route type
generation, a structural gate, a shared-package type path, and representative
tests without credentials or production access.
