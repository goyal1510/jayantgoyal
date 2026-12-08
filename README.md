# jayantgoyal

`jayantgoyal` is the product-first monorepo for products built by Jayant. The
repository name matches the `jayantgoyal.com` domain; it is a technical
namespace, not Jayant's expanded personal name or an umbrella product brand.

The repository currently contains four independently deployed web clients:

| Product   | Client               | Local | Production                                               |
| --------- | -------------------- | ----- | -------------------------------------------------------- |
| Portfolio | `apps/portfolio/web` | 3000  | [jayantgoyal.com](https://jayantgoyal.com)               |
| Studio    | `apps/studio/web`    | 3001  | [studio.jayantgoyal.com](https://studio.jayantgoyal.com) |
| Admin     | `apps/admin/web`     | 3002  | [admin.jayantgoyal.com](https://admin.jayantgoyal.com)   |
| Auth      | `apps/auth/web`      | 3003  | [auth.jayantgoyal.com](https://auth.jayantgoyal.com)     |

## Repository map

```text
apps/
├── portfolio/
│   ├── web/            # Public Portfolio client
│   └── contracts/      # Portfolio/Admin data contracts
├── studio/web/         # Products, tools, games, and private workspaces
├── admin/web/          # CMS, account, and deployment operations
└── auth/web/           # Shared entry and account-security experience

packages/
├── foundation/identity/ # Person, technical namespace, products, hosts
├── integrations/github/
├── web/                # Auth, brand, URLs, SEO, UI, and Tailwind contracts
└── tooling/            # ESLint and TypeScript configuration

assets/brand/
├── web/                # Canonical web favicon assets
└── social/             # Canonical product social previews
docs/                   # Canonical current-state documentation
scripts/                # Repository checks and operational helpers
supabase/               # Migrations, schema snapshots, and local config
```

There are no placeholder mobile, desktop, commerce, advertising, or sales
implementations. A real client or capability is added inside the owning product
when it exists, while remaining in this monorepo.

## Local development

The Codex plugin covers styling, repository structure, all four products,
spreadsheets, data and development workflows. Install from the public repository
without manually cloning the monorepo:

```bash
codex plugin marketplace add goyal1510/jayantgoyal --ref main --sparse .agents/plugins --sparse plugins/jayantgoyal
codex plugin add jayantgoyal@jayantgoyal
```

From an existing checkout, `pnpm plugin:install` is also available with Python 3.9+
and Codex CLI. No app dependencies or environment files are needed for source
navigation. Start a new session and try `$jayantgoyal help` or
`$jayantgoyal styling`. See the [plugin guide](docs/engineering/jayantgoyal-plugin.md)
for the complete workflow menu and public-source reading requirements.

Requirements: Node.js from `.nvmrc` (currently 22.23.4) and pnpm from the root
`package.json` `packageManager` field (currently 10.34.7).

```bash
nvm install
nvm use
pnpm install
cp apps/portfolio/web/.env.example apps/portfolio/web/.env.local
cp apps/studio/web/.env.example apps/studio/web/.env.local
cp apps/admin/web/.env.example apps/admin/web/.env.local
cp apps/auth/web/.env.example apps/auth/web/.env.local
pnpm dev
```

Copy only the environment contract for the client you are running. Each
`.env.local` is ignored and must never be committed.

Run one client with its workspace name, for example:

```bash
pnpm --filter @jayantgoyal/studio-web dev
```

## Quality checks

```bash
pnpm check:architecture
pnpm check:brand-assets
pnpm check:identity
pnpm check:seo
pnpm check:service-role
pnpm check:source-health
pnpm check:dead-code
pnpm check:docs
pnpm lint
pnpm check-types
pnpm test
pnpm build
```

## Documentation

[Documentation index](docs/README.md) is the source of truth for the repository,
architecture, products, clients, shared systems, engineering, operations, and
reference material. Documentation describes the current system only; this
repository does not maintain session entries, progress logs, completed-plan
archives, or an architecture history ledger.

Useful starting points:

- [Architecture principles](docs/architecture/principles.md)
- [Naming contract](docs/shared-systems/design-and-brand/naming-contract.md)
- [Runtime topology](docs/architecture/runtime-topology.md)
- [Repository inventory](docs/reference/repository-inventory.md)
- [Database schema catalog](docs/shared-systems/data/schema-catalog.md)
- [Environment variables](docs/reference/environment-variables.md)
- [Operational runbooks](docs/operations/runbooks.md)
