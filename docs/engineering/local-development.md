# Local development

## Requirements

- Node.js 22.23.4 (the security-patched Node 22 release pinned in `.nvmrc`)
- pnpm 10.34.7, pinned by the root package manifest
- Supabase CLI for local or linked database tasks

Install once at the repository root:

```bash
nvm install
nvm use
pnpm install
```

Copy only the environment contract for the client you are running:

```bash
cp apps/portfolio/web/.env.example apps/portfolio/web/.env.local
cp apps/studio/web/.env.example apps/studio/web/.env.local
cp apps/admin/web/.env.example apps/admin/web/.env.local
cp apps/auth/web/.env.example apps/auth/web/.env.local
```

Each `.env.example` is authoritative for that client. Do not give every client
the union of all secrets. Turbo build hashing is likewise owned by each
client's `turbo.json`.

## Run clients

```bash
pnpm dev
pnpm --filter @jayantgoyal/portfolio-web dev  # http://localhost:3000
pnpm --filter @jayantgoyal/studio-web dev     # http://localhost:3001
pnpm --filter @jayantgoyal/admin-web dev      # http://localhost:3002
pnpm --filter @jayantgoyal/auth-web dev       # http://localhost:3003
```

## Vercel environment configuration

Use the Vercel dashboard for the owning client project to obtain its Development
configuration, and populate only that client's ignored `.env.local` using its
`.env.example` contract. Do not copy Production secrets into local development.

The repository does not install the optional Vercel CLI because its dependency
and bundled-code graph contains unresolved security advisories. Do not bypass
that restriction with an unpinned `pnpm dlx vercel` invocation. Production
continues to deploy through the existing Vercel Git integration.

Do not commit `.vercel` or local environment files.

## Adding code

- Add an implemented client at `apps/<product>/<platform>`.
- Keep product contracts at `apps/<product>/contracts` when another client or
  an administrative product genuinely consumes them.
- Add provider adapters under `packages/integrations` only for stable reuse.
- Add web-only contracts under `packages/web`.
- Update the relevant central documentation page in the same change.

Run the ownership and quality gates described in [testing.md](testing.md) before
shipping.
