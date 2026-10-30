# Vercel deployment

Each web client is an independent Vercel project connected to the same GitHub
repository and deployed from `main`.

| Product   | Vercel root directory | Production host          |
| --------- | --------------------- | ------------------------ |
| Portfolio | `apps/portfolio/web`  | `jayantgoyal.com`        |
| Studio    | `apps/studio/web`     | `studio.jayantgoyal.com` |
| Admin     | `apps/admin/web`      | `admin.jayantgoyal.com`  |
| Auth      | `apps/auth/web`       | `auth.jayantgoyal.com`   |

The install command uses the repository lockfile. The client build command is
its normal workspace/Next.js build; application-specific environment values
are configured only on projects that consume them.

Use the Node.js 22 runtime for all four projects. The repository requires
22.23.4 or a newer patch in that major, matching the minimum security baseline
in the root manifest. Vercel manages runtime patch selection independently of
the local `.nvmrc`; verify its deployed runtime has the security update and
redeploy affected projects after runtime or dependency updates. A local Node
upgrade does not patch an existing production deployment.

## Function region

Each client's committed `vercel.json` pins functions to Mumbai (`bom1`), near
Supabase's `ap-south-1` database. Keep the Vercel project default function region
at `bom1` too. This applies to new deployments; verify all four production
aliases reference a READY deployment of the merged commit with `bom1` regions.
The build region and CDN edge location are separate from the function region.

Request-created Supabase clients reuse live token verification only within that
request and invalidate it on session changes. IAM decisions and RLS remain live
inside database transactions; no cross-request authorization cache is used.
Admin batches overview tables and shell profile/capabilities; Auth reuses its
profile read between layouts and pages within one RSC request. The shared
transaction setup combines role and claims configuration for all four clients.

## Project contract

Each project must keep:

- the root directory shown above;
- pnpm installation from the repository root lockfile;
- the client-specific build command/root discovered by Vercel;
- only the environment variables listed by that client's `.env.example`;
- the ignored-build command below;
- the canonical Production domain and generated Preview domains;
- Git integration targeting `main` for Production.

A shared package or root tool can affect several projects. Changing only a
client root in Vercel without the repository path move leaves deployment and
local architecture inconsistent.

## Ignored build step

Because Vercel executes the ignored-build command from the configured client
root, use the three-level path back to the repository script:

```text
Portfolio: node ../../../scripts/ignore-build.mjs apps/portfolio/web
Studio:    node ../../../scripts/ignore-build.mjs apps/studio/web
Admin:     node ../../../scripts/ignore-build.mjs apps/admin/web
Auth:      node ../../../scripts/ignore-build.mjs apps/auth/web
```

Keep Vercel's monorepo **Skip deployment** setting enabled for every project so
Vercel can avoid queuing deployments for unaffected workspace dependency
graphs. The repository detector is a second guard for global paths outside the
workspace graph, such as documentation and database migrations.

The detector reads the target client's declared workspace dependencies and
recursively watches their directories. This includes shared workspaces outside
`packages/`, such as `apps/portfolio/contracts`. It also watches repository
build configuration and its own implementation. If the graph, deployment
range, or Git diff cannot be read safely, it builds instead of risking a false
skip.

## Environment ownership

`apps/<product>/web/.env.example` defines the variables for each project, while
`apps/<product>/web/turbo.json` defines the values that affect that client's
build hash. Preview uses generated deployment origins where required; there is
no persistent staging branch or staging domain.

Each project's Production environment needs its own Secret `APP_DATABASE_URL`
for the matching restricted role: `jg_portfolio`, `jg_studio`, `jg_admin`, or
`jg_auth`. Local env files do not configure Vercel. Never copy the root
operator `DATABASE_URL` into an application project. The server adapter bundles
the Supabase CA; no local certificate path is required on Vercel. Deploy again
after changing an environment variable so the new functions receive it.

For direct CLI deployments, run from the monorepo root and select the existing
project explicitly. The root `.vercelignore` excludes local credentials,
Supabase machine state, and build caches. A production deployment created with
`--skip-domain` can be checked before promotion to its canonical domain.

Auth is the canonical interactive entry/security owner at
`auth.jayantgoyal.com`. Studio and Admin retain redirect aliases and narrow
callback compatibility for already-issued links; those paths do not change
normal ownership.

## Build and runtime validation

Before a production push, run the frozen install when the lockfile changed,
all structural/quality checks, strict types, tests, and the full production
build. A Next.js build that ignores framework type errors does not replace
`pnpm check-types`.

After the push:

1. Confirm the GitHub Quality workflow is green for the exact commit.
2. Confirm every affected Vercel project reaches `Ready` for that commit.
3. Check the deployment root/build logs for unexpected workspace selection.
4. Smoke the canonical route for each affected product.
5. For shared Auth changes, test a protected Studio return and Admin admission.
6. For public content/SEO changes, verify canonical metadata, robots, and a
   representative dynamic page.
7. For provider changes, exercise only the affected safe read/action without
   exposing credentials in evidence.

Production and Preview each require the owning app's restricted
`APP_DATABASE_URL`. GitHub Quality's `PORTFOLIO_BUILD_DATABASE_URL` secret uses
the restricted Portfolio login because public content is read during prerendering.
Never use the root operator credential for either deployment or CI builds.

## Rollback

Prefer reverting the responsible Git commit and letting all affected projects
redeploy from one consistent repository state. A Vercel-only redeploy is useful
for a transient failed build but does not undo a bad source/configuration
change. If an environment variable caused the incident, restore/rotate it in
the owning project, redeploy that exact known source revision, and verify
cross-product Auth/session behavior when relevant.

## Shipping

Before pushing directly to `main`, fetch `origin/main`, verify the reviewed
commit contains the latest base, run the full quality gates, inspect for secrets
and generated files, and update all four Vercel root directories atomically
with the repository path change. After pushing, verify GitHub Actions and all
affected deployments.
