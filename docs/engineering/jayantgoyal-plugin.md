# jayantgoyal.com plugin

The monorepo owns **jayantgoyal.com**, a skills-only development plugin covering
Portfolio, Auth, Studio, Admin, styling/components, repository structure,
spreadsheets, data/storage and engineering workflows. The
[manifest](../../plugins/jayantgoyal/plugin.json) supplies listing metadata and
setup; the [entry skill](../../plugins/jayantgoyal/skills/jayantgoyal/SKILL.md)
routes questions to focused packaged workflows.

## Install without cloning the monorepo

With a current Codex CLI on `PATH`, register the public GitHub marketplace and
install the plugin:

```bash
codex plugin marketplace add goyal1510/jayantgoyal && codex plugin add jayantgoyal@jayantgoyal
```

Codex downloads the catalog and plugin from the default branch (`main`) into its
managed cache. `&&` installs the plugin only after marketplace registration succeeds.
For fewer checked-out files, optionally add `--sparse .agents/plugins --sparse plugins/jayantgoyal`
to the marketplace step. The short form can download more repository content. No deployment,
Plugin Directory publication, identity verification, API billing or application
dependency installation is needed. For another branch or tag, add
`--ref <branch-or-tag>` to the marketplace registration step; no code checkout is needed.
Start a new Codex session or restart the
desktop app after installation. Workspace policies can restrict availability.

To update, refresh the marketplace and reinstall the plugin:

```bash
codex plugin marketplace upgrade jayantgoyal && codex plugin add jayantgoyal@jayantgoyal
```

## Uninstall or switch marketplace sources

```bash
codex plugin remove jayantgoyal@jayantgoyal
codex plugin marketplace remove jayantgoyal
```

The first command removes the installed plugin/cache; the second unregisters
its catalog. To switch between a checkout-backed catalog and GitHub, unregister
this marketplace and register the desired source, then reinstall. These actions
do not delete the monorepo or affect other marketplaces. A project's
`.codex/config.toml` may still enable it while that project is open.

## Install from an existing checkout

With Python 3.9+ and Codex CLI, run from the checkout:

```bash
pnpm plugin:install
```

No application dependency installation is needed. Without pnpm:

```bash
python3 scripts/plugins/install.py
```

The [installer](../../scripts/plugins/install.py) registers this checkout's
marketplace and installs `jayantgoyal@jayantgoyal` through the official CLI.
It stops if registration fails and never edits Codex settings directly. Use
`pnpm plugin:install --dry-run` to inspect its commands. This user-scoped
installation can serve other local sessions. Keep the registered checkout path
available and rerun after moving it or updating plugin resources.

## Workflows and examples

Use `$jayantgoyal <topic> <question>` or select a focused skill in the client.
Topic selectors route natural-language requests; they are not shell subcommands
or live MCP tools. Ordinary questions work without an explicit topic.

| Topic        | Packaged workflow                                                      | Example question                                                             |
| ------------ | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| help         | [Help](../../plugins/jayantgoyal/skills/help/SKILL.md)                 | What workflows and information are available?                                |
| structure    | [Structure](../../plugins/jayantgoyal/skills/structure/SKILL.md)       | Explain the tree, workspace graph and code ownership.                        |
| styling      | [Styling](../../plugins/jayantgoyal/skills/styling/SKILL.md)           | Explain tokens, themes, controls, side sheets and responsive layout.         |
| portfolio    | [Portfolio](../../plugins/jayantgoyal/skills/portfolio/SKILL.md)       | Trace CMS content, Blog publication, SEO and editorial styling.              |
| auth         | [Auth](../../plugins/jayantgoyal/skills/auth/SKILL.md)                 | Explain sessions, MFA, safe returns and account security.                    |
| studio       | [Studio](../../plugins/jayantgoyal/skills/studio/SKILL.md)             | Locate tools, games, files, Scratchpad and expense workflows.                |
| admin        | [Admin](../../plugins/jayantgoyal/skills/admin/SKILL.md)               | Trace CMS mutations, roles, overrides and endpoint authorization.            |
| spreadsheets | [Spreadsheets](../../plugins/jayantgoyal/skills/spreadsheets/SKILL.md) | Explain the grid, formula engine, autosave, persistence and limits.          |
| data         | [Data](../../plugins/jayantgoyal/skills/data/SKILL.md)                 | Map schemas, RLS, storage, transactions and migration ownership.             |
| drizzle      | [Drizzle](../../plugins/jayantgoyal/skills/drizzle/SKILL.md)           | Explain database setup, app credentials, pooling/TLS and migration commands. |
| development  | [Development](../../plugins/jayantgoyal/skills/development/SKILL.md)   | Show setup, environment contracts, checks and deployment topology.           |
| trace        | [Trace](../../plugins/jayantgoyal/skills/trace/SKILL.md)               | Follow a feature through UI, state, API, auth, data and failures.            |
| plan-change  | [Plan a change](../../plugins/jayantgoyal/skills/plan-change/SKILL.md) | Identify owning files, synchronized contracts and validation.                |

For example: “Use $jayantgoyal styling to explain the shared side-sheet header.”
Setup is a separate [get-started workflow](../../plugins/jayantgoyal/skills/get-started/SKILL.md).
The package contains fifteen skills including setup and the entry point.

The [Drizzle setup workflow](../../plugins/jayantgoyal/skills/drizzle/SKILL.md)
adds `drizzle` (also `database setup`), covering app credentials, TLS/pooling,
offline schema generation, local database harnesses and guarded hosted commands.
It distinguishes explaining setup from provisioning credentials or applying migrations.

## Source access and detail

Use an assigned checkout first, preserving its branch and local changes.
Without a checkout, use the public GitHub repository through the host's web,
repository or read-only HTTP tools. Resolve the requested ref to a commit, then
read source/docs at that commit and cite matching links. Public reading does not
require cloning. If the host has no source-reading tools, explain that limit;
the plugin cannot manufacture a connection.

The packaged [source contract](../../plugins/jayantgoyal/skills/jayantgoyal/references/source-access.md)
and [knowledge map](../../plugins/jayantgoyal/skills/jayantgoyal/references/knowledge-map.md)
route to maintained detailed docs and implementation. Topics carry responsibility
maps, reading paths, concrete conventions, cross-product constraints, failure
cases and expected answer structure. They avoid copying the complete codebase or
maintaining a second canonical documentation tree. Current source overrides stale
guidance; remote source cannot see unpublished local edits or establish deployed
state. Tests must be run before claiming they passed.

“Sheet” covers two distinct subjects: side-sheet UI in styling and native Studio
spreadsheets in the spreadsheet workflow. Neither implies that private sheet
contents or other live records are exposed. The plugin provides no MCP server,
application account access, database connection or deployment authority. Editing
requires a writable checkout and the user's requested scope.

## Package and optional public listing

Run `pnpm plugin:check` and `pnpm plugin:package` with Python 3.9+. The
[packager](../../scripts/plugins/package.py) builds
`dist/plugins/jayantgoyal-<version>.zip`, with `plugin.json` at its root, the
fifteen skills and UI metadata, two shared references, and a canonical brand
icon. An explicit allowlist excludes application source, credentials, development
settings and unlisted files. Symlinked inputs are rejected; fixed ZIP metadata
makes repeated builds reproducible. Archives and Python caches are Git-ignored.

A public Plugin Directory listing remains optional and separate from GitHub
installation. Upload the ZIP in [OpenAI Plugins](https://platform.openai.com/plugins)
under a verified developer identity, resolve automated findings, submit for review
and publish after approval. A package build or upload is not a published listing.
OpenAI currently does not support adding an MCP server to an already published
skills-only plugin; future live tools would need a separate submission in that case.

## Maintenance and validation

Keep product detail in canonical code/docs and workflow instructions in this
package. Update its manifest version for releases. New packaged resources must
be explicitly added to the packager allowlist. Check links from an extracted ZIP
so an installed cache does not accidentally depend on outside repository files.

`pnpm plugin:check` verifies install sequencing/failures, dry-run isolation,
archive isolation, resource links, complete skill packaging, reproducibility,
symlink rejection, safe filenames, frontmatter/UI metadata and listing limits.
The packager validates metadata and relative resource links before writing the ZIP;
CI runs both the tests and packaging command. The validator intentionally supports
this package’s single-line plain/JSON-quoted YAML metadata convention; complex
YAML must be converted to that convention. The installed skill-creator validator
can provide an additional independent format check.
Run documentation, architecture, source-health and dead-code checks for integration.
Actual client activation and remote public reading require separate verification.

See OpenAI's [packaging guide](https://developers.openai.com/plugins/build/plugins)
and [skills guide](https://developers.openai.com/plugins/build/skills).
