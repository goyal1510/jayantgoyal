---
name: jayantgoyal
description: Explore and work with the jayantgoyal monorepo across styling, repository structure, Portfolio, Auth, Studio, Admin, spreadsheets, data, and development. Use to discover workflows, explain source, trace features, or plan requested changes from an assigned checkout or public GitHub source.
---

# jayantgoyal.com

This is the plugin's entry point. Accept ordinary questions or a topic after
`$jayantgoyal`, such as `$jayantgoyal styling explain side-sheet headers`.
These are natural-language workflow selectors, not executable CLI subcommands.

## Select a workflow

| Topic                                                           | Read the packaged skill                  |
| --------------------------------------------------------------- | ---------------------------------------- |
| Help and available prompts                                      | [help](../help/SKILL.md)                 |
| Setup and source selection                                      | [get-started](../get-started/SKILL.md)   |
| Repository tree, packages, boundaries                           | [structure](../structure/SKILL.md)       |
| CSS, Tailwind, tokens, themes, components, side sheets          | [styling](../styling/SKILL.md)           |
| Public editorial pages, Blog, Work, SEO, contact, analytics     | [portfolio](../portfolio/SKILL.md)       |
| Entry, recovery, MFA, profile, sessions, returns                | [auth](../auth/SKILL.md)                 |
| Tools, games, files, Scratchpad, finance, catalog               | [studio](../studio/SKILL.md)             |
| CMS, users, roles, capabilities, privileged endpoints           | [admin](../admin/SKILL.md)               |
| Native spreadsheet engine, formulas, persistence and limits     | [spreadsheets](../spreadsheets/SKILL.md) |
| Database schema, RLS, IAM, storage, transactions, migrations    | [data](../data/SKILL.md)                 |
| Database/Drizzle setup, credentials, TLS, generation and checks | [drizzle](../drizzle/SKILL.md)           |
| Setup, environments, checks, provider/deployment operations     | [development](../development/SKILL.md)   |
| End-to-end implementation or debugging path                     | [trace](../trace/SKILL.md)               |
| Change locations, synchronized contracts and checks             | [plan-change](../plan-change/SKILL.md)   |

Read only the relevant workflow and its linked resources. For cross-product
questions combine the smallest relevant set. “Sheet” may refer to side-sheet UI
or the spreadsheet workspace: infer from context or clarify if that changes the
answer. If the user only asks what is available, help requires no repository read.

For database setup and Drizzle commands, read [drizzle](../drizzle/SKILL.md).
The `database` and `database-setup` topic phrases also route there; use `data`
for schema/authorization architecture.

## Source and output contract

For implementation facts, follow [source access and evidence](references/source-access.md).
Use the assigned checkout or read the public GitHub repository at one verified
commit without cloning. No bundled MCP server or private account connection is
provided; public reading depends on the host's web/repository/HTTP tools.

The [knowledge map](references/knowledge-map.md) routes to detailed canonical docs
and source. Packaged knowledge supplies orientation, not a continuously synchronized
copy of every source file. Verify current implementation, cite paths and symbols,
and state the selected source/commit and any evidence limits.

Lead with the answer and owner. Explain the relevant structure, flow or contract
in detail proportional to the request, with source links and current limitations.
When asked to implement, follow the user's scope in a writable assigned checkout.
Read-only access or installation alone does not authorize live actions, source
changes, Git mutations, migrations, deployment, role changes or access to records.
