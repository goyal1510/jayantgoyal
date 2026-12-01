# Environment variables

This is the exact secret-free ownership reference for all four current web
clients. The `.env.example` files remain the executable contract.

## Shared Supabase and Auth variables

| Variable                               | Clients                        | Exposure      | Purpose and missing behavior                                                                                                              |
| -------------------------------------- | ------------------------------ | ------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | Portfolio, Studio, Admin, Auth | public        | Supabase project origin. Required for canonical data/auth; product-specific public fallbacks are limited.                                 |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Portfolio, Studio, Admin, Auth | public        | RLS-bound anonymous key. It is not a service-role secret.                                                                                 |
| `SUPABASE_SECRET_KEY`                  | Studio, Admin                  | secret/server | Elevated operations after independent authorization. Never used by Portfolio/Auth or client modules.                                      |
| `NEXT_PUBLIC_AUTH_SESSION_MODE`        | Studio, Admin, Auth            | public        | `platform`, `compatibility`, or `legacy`; defaults to shared `platform`.                                                                  |
| `NEXT_PUBLIC_AUTH_COOKIE_DOMAIN`       | Studio, Admin, Auth            | public        | Optional validated `.localhost`/`.test` shared development domain; production domain is code-owned.                                       |
| `NEXT_PUBLIC_AUTH_URL`                 | Portfolio, Studio, Admin, Auth | public        | Canonical/local Auth entry and account-menu lookup origin; strict resolution falls back to canonical production or recognized local Auth. |

## Application origin variables

| Variable                          | Clients                        | Exposure | Purpose                                                                                       |
| --------------------------------- | ------------------------------ | -------- | --------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`            | Portfolio, Studio, Auth        | public   | Current client's canonical origin. Auth Preview may derive its generated origin when omitted. |
| `NEXT_PUBLIC_PORTFOLIO_URL`       | Portfolio, Studio, Admin, Auth | public   | Portfolio links and allowed Auth return origin.                                               |
| `NEXT_PUBLIC_STUDIO_URL`          | Portfolio, Studio, Admin, Auth | public   | Studio direct links/current origin and allowed Auth return origin.                            |
| `NEXT_PUBLIC_ADMIN_URL`           | Portfolio, Studio, Admin, Auth | public   | Admin account-menu destination and allowed Admin return origin.                               |
| `NEXT_PUBLIC_AUTH_RETURN_ORIGINS` | Auth                           | public   | Optional comma-separated exact Preview origins; never use wildcard or secret values.          |

Canonical production and development origins are owned by
`@jayantgoyal/identity`. `@jayantgoyal/web-urls` projects that registry into
environment-aware URL helpers, while `@jayantgoyal/web-brand` supplies public
labels and descriptions. Environment overrides exist for local/Preview
routing, not to create a second production identity registry.

## Portfolio variables

| Variable                             | Exposure                      | Requirement/fallback                                                                                                |
| ------------------------------------ | ----------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `CONTACT_RATE_LIMIT_SECRET`          | secret/server                 | Required for `/api/contact`; missing/invalid value fails closed with unavailable.                                   |
| `GITHUB_TOKEN`                       | secret/server                 | Required for live GitHub contribution/code data; provider routes return safe unavailable state when absent/failing. |
| `CLOUDFLARE_API_TOKEN`               | secret/server                 | Zone-scoped Analytics Read token for `/analytics`; missing/failing configuration renders a safe unavailable state.  |
| `CLOUDFLARE_ZONE_ID`                 | server configuration          | Exact Portfolio zone selected by the server-only Cloudflare GraphQL query.                                          |
| `CLOUDFLARE_ACCOUNT_API_TOKEN`       | secret/server                 | Account-scoped Account Analytics Read token for aggregate Web Analytics/RUM metrics.                                |
| `CLOUDFLARE_ACCOUNT_ID`              | server configuration          | Exact account selected for the server-only Web Analytics GraphQL query.                                             |
| `CLOUDFLARE_WEB_ANALYTICS_SITE_TAG`  | server configuration          | Exact Web Analytics site tag used to isolate Portfolio RUM measurements.                                            |
| `RESEND_API_KEY`                     | secret/server                 | Required to deliver contact enquiries; contact UI may render without it but delivery fails safely.                  |
| `RESEND_FROM_EMAIL`                  | server configuration          | Optional sender identity; code has a Resend onboarding fallback for development.                                    |
| `GOOGLE_RESUME_DOCUMENT_ID`          | secret-adjacent server config | Optional as a complete Google export group; missing group serves checked-in/CMS fallback.                           |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL`       | secret-adjacent server config | Google service identity for read-only Drive export.                                                                 |
| `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` | secret/server                 | Private signing key; escaped newlines are normalized only in server route code.                                     |

The three Google variables form one functional group. Partial configuration is
treated as unavailable and uses the static/CMS Resume fallback.

## Studio variables

| Variable             | Exposure      | Requirement/fallback                                                                  |
| -------------------- | ------------- | ------------------------------------------------------------------------------------- |
| `WORDLE_SEED_SECRET` | secret/server | Protects deterministic online Wordle seed selection; required for secure online play. |

Studio's secret key is reserved for server-only, independently authorized
Auth administration operations. Application queries and atomic SQL routines use
the verified session and restricted database login with RLS; Storage uses the session client.

## Admin variables

Admin's secret key supports Auth administration and Storage operations only
after a live capability check. Content, IAM and section-presentation database
operations use its restricted database login and request authorization.

## Auth-only variables

Auth uses the shared Supabase/session variables plus `NEXT_PUBLIC_SITE_URL`,
`NEXT_PUBLIC_PORTFOLIO_URL`, `NEXT_PUBLIC_STUDIO_URL`,
`NEXT_PUBLIC_ADMIN_URL`, and `NEXT_PUBLIC_AUTH_RETURN_ORIGINS`. It intentionally
has no `SUPABASE_SECRET_KEY`.

## LinkedIn operator variables

| Variable                               | Exposure            | Requirement/fallback                                                                   |
| -------------------------------------- | ------------------- | -------------------------------------------------------------------------------------- |
| `LINKEDIN_CLIENT_ID`                   | local configuration | Required by `scripts/linkedin/auth.mjs`; stored only in the ignored LinkedIn env file. |
| `LINKEDIN_CLIENT_SECRET`               | secret/local        | Required for OAuth token exchange; never committed, printed, or passed as an argument. |
| `LINKEDIN_REDIRECT_URI`                | local configuration | Optional; defaults to `http://localhost:3333/callback`.                                |
| `NEXT_PUBLIC_SUPABASE_URL`             | public              | Reused from Admin local configuration for authenticated ledger requests.               |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | public              | Reused with a normal user session; RLS enforces Portfolio capabilities.                |

The tooling never accepts a secret key. LinkedIn and Supabase tokens are
stored in separate ignored owner-only files so either provider can be renewed
without coupling the credentials.

## Local development files

Privileged and app-specific values live in each client's ignored `.env.local`,
using the same names as that client's `.env.example`. Do not create a union
environment file. Do not add the ephemeral `VERCEL_OIDC_TOKEN` to local
development files. `TEST_USER_EMAIL`, `TEST_USER_PASSWORD`, and the three
`LINKEDIN_*` operator variables remain dedicated-tool inputs, not web-client
runtime secrets.

## Rotation and incident rule

If a secret may have been exposed, rotate/revoke it at the provider first,
update only consuming environments, redeploy affected clients, and inspect logs
and Git history without printing the value. Removing a secret from the latest
commit does not remove it from history or provider validity.

## Database operator variables

Root `.env.database.example` documents operator-only `DATABASE_URL` for
restricted-login provisioning and explicit read-only PostgreSQL metadata checks. Optional
`DATABASE_CA_FILE` selects a trusted database CA certificate PEM. Copy the template only to
ignored `.env.database.local`; it is not a web client environment contract.
`ORM_TEST_POSTGRES_BIN` optionally selects local PostgreSQL binaries for the
disposable ORM checks. The default local checks do not read a hosted URL.

For where to obtain the PostgreSQL role/password, choose a connection mode, and
verify the connection, see [Drizzle setup and usage](../shared-systems/data/drizzle.md).

## Application PostgreSQL variables

All four clients consume their own server-only `APP_DATABASE_URL`. Use the
owning role (`jg_portfolio`, `jg_studio`, `jg_admin`, `jg_auth`), never a shared
owner/service-role URL. `pnpm db:credentials:provision <product>` uses the root
operator connection to provision a restricted login and writes only that app's
ignored `.env.local`.
These credentials must also be installed separately in each app's deployment
secret manager before deploying the migrated server code.

Optional `APP_DATABASE_CA_PEM` overrides the reviewed bundled Supabase root CA.
Both certificate and hostname verification remain enabled. The normal Supabase
HTTP/session environment remains required for Auth, Storage and Realtime.
See [Drizzle and Supabase](../shared-systems/data/drizzle.md).

Supabase API keys use the modern `sb_publishable_` and `sb_secret_` formats.
API keys belong in the `apikey` header; bearer authorization carries a signed-in
user access token, not a modern API key. Existing user sessions and database
credentials are independent of this API key configuration.
