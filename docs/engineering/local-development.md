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

## GitHub Codespaces

Create one Codespace for the repository from the `main` branch. The checked-in
`.devcontainer/devcontainer.json` selects Node.js 22 and a minimum
2-core/8-GB/32-GB machine. Setup and refresh select the patched Node version from
`.nvmrc` through nvm, including in an existing Codespace whose base image has
an older runtime. Setup installs pnpm 10.34.7, installs the frozen
workspace graph, and generates Next.js route types. The resume/branch-change
maintenance command repeats those idempotent operations from the cache; neither
command runs a full build or test suite.

```bash
bash .devcontainer/setup.sh
bash .devcontainer/refresh.sh
```

Codespaces development secrets are injected into terminal sessions at runtime,
not image-build time. Do not materialize them in `.env.local`. The application
wrappers derive exact private forwarded URLs from `CODESPACE_NAME` and
`GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN`, leave the cookie-domain override
unset, and expose only the owning application's privileged variables to its
Next.js process:

```bash
pnpm dev:codespaces:portfolio
pnpm dev:codespaces:studio
pnpm dev:codespaces:admin
pnpm dev:codespaces:auth
```

Ports 3000-3003 are private by default and require the same GitHub account to
open them. Stop the Codespace when it is idle; personal-account Codespaces have
a monthly included quota, not unlimited lifetime compute.

### Git workflow

Use the active Codespace checkout as the working copy. Codespaces supplies Git
authentication; use normal `git fetch`, `git push`, and repository commands
without setting up a second account, clone, credential helper, or SSH key.
Keep Git identity/signing configuration in the environment, not the repository.
Do not print credentials or store them in files. Whether to push directly to
`main` or use a feature branch depends on the task's explicit shipping request.

## Run clients

```bash
pnpm dev
pnpm --filter @jayantgoyal/portfolio-web dev  # http://localhost:3000
pnpm --filter @jayantgoyal/studio-web dev     # http://localhost:3001
pnpm --filter @jayantgoyal/admin-web dev      # http://localhost:3002
pnpm --filter @jayantgoyal/auth-web dev       # http://localhost:3003
```

## Vercel environment configuration (outside Codespaces)

Use the Vercel dashboard for the owning client project to obtain its Development
configuration, and populate only that client's ignored `.env.local` using its
`.env.example` contract. Do not copy Production secrets into local development.
In Codespaces, use Codespaces secrets and the application wrapper instead.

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
