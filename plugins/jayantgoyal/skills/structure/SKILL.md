---
name: structure
description: Explain the jayantgoyal monorepo tree, workspaces, dependency direction, package exports, and change placement. Use for architecture and where-code-belongs questions.
---

Start with [source access and evidence](../jayantgoyal/references/source-access.md).
Use an assigned checkout or read public GitHub source at one verified commit;
installation alone does not provide a repository connection. For additional
related documentation, use the [knowledge map](../jayantgoyal/references/knowledge-map.md).

# Repository Structure

Read `docs/architecture/repository-structure.md`, `docs/architecture/ownership-boundaries.md`,
`docs/architecture/change-placement-guide.md`, and relevant package catalog entries.
Verify against `pnpm-workspace.yaml`, root `package.json`, and owning manifests.

Explain these ownership layers with concrete current directories:

- `apps/portfolio/web`, `apps/auth/web`, `apps/studio/web`, `apps/admin/web`:
  independently deployed web clients; no cross-client source imports.
- `apps/portfolio/contracts`: framework-neutral Portfolio data contract shared
  with Admin; administrative editing does not transfer product ownership.
- `packages/foundation`: framework-neutral identity, product, host and origin registry.
- `packages/web`: web auth, brand, URLs, SEO, shared UI, and styling foundations.
- `packages/integrations`: shared provider/database boundaries.
- `packages/tooling`: compiler/lint configuration; `scripts`: repository automation.
- `docs`: current-state central documentation; `drizzle`: maintained migration
  queue; `supabase/schemas`: recorded deployed schema snapshots.
- `plugins/jayantgoyal`: this development plugin, outside the pnpm workspace graph.

Inspect package `exports`, each client's aliases, Next.js `src/app` routes and
`src/proxy.ts`, root Turbo configuration and per-client task inputs when relevant.
Follow dependency edges rather than guessing from filenames. Reusable packages
cannot import clients; products share stable contracts, not another app's source.
Keep new product rules local until real stable reuse exists. No empty future clients.

Return an annotated tree scoped to the question, dependency/ownership explanation,
and source links. For placement advice name the narrowest owning directory and
why, plus synchronized contracts/docs/checks. `pnpm check:architecture` verifies
ownership changes. Do not recite every file or propose structural edits unasked.
