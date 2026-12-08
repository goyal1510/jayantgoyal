---
name: development
description: Explain jayantgoyal local setup, workspace commands, environment contracts, tests, builds, quality gates, provider setup and deployment topology. Use for operating or contributing to this monorepo.
---

Start with [source access and evidence](../jayantgoyal/references/source-access.md).
Use an assigned checkout or read public GitHub source at one verified commit;
installation alone does not provide a repository connection. For additional
related documentation, use the [knowledge map](../jayantgoyal/references/knowledge-map.md).

# Development And Operations

Read `docs/engineering/local-development.md`, `configuration.md`, `testing.md`,
`docs/reference/commands.md`, `environment-variables.md`,
`docs/operations/deployment/vercel.md`, and runbooks only as needed.
Verify commands/versions from `.nvmrc`, root `package.json`, owning client
manifests, `pnpm-workspace.yaml`, `turbo.json`, and client task configuration.

Explain setup in dependency order: supported Node/pnpm, frozen dependency graph,
only the owning app's `.env.example`, local origin/cookie/return contracts and
owning dev command. Source navigation needs none of those runtime steps.
List variable names/purpose/exposure, not secret values. Do not give every app
all credentials or equate local/Preview/production configuration.

Map the requested change to architecture, identity/brand/SEO/service-role,
source-health/dead-code/docs, lint, strict types, focused tests, app builds and
any authorized local database validation. Build success does not replace types.
Respect local resource-budget instructions; remote write tests and deployments
are distinct from ordinary checks. Do not run a full suite for a read-only question.

Explain the four app deployment roots, provider ownership and failure/runbook
paths. Treat deployment, migrations, credentials, publishing and Git mutations
as actions needing their own task authorization. Return exact verified commands,
prerequisites, affected client scope, relevant validation and source links.
