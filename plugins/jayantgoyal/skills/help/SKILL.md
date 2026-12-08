---
name: help
description: Show the workflows and supported questions in the jayantgoyal.com plugin, including styling, structure, products, spreadsheets, data, and development. Use for plugin help and capability discovery.
---

# Plugin Help

List the available workflow choices and example prompts from the packaged skills.
No source fetch is needed just to explain the plugin menu.

| Topic        | Example after `$jayantgoyal`                                                |
| ------------ | --------------------------------------------------------------------------- |
| structure    | `structure explain the repository tree and package ownership`               |
| styling      | `styling explain theme tokens, components, and side sheets`                 |
| portfolio    | `portfolio trace Blog content from CMS to rendering`                        |
| auth         | `auth explain sign-in, MFA, and cross-product returns`                      |
| studio       | `studio show implemented tools, games, and workspaces`                      |
| admin        | `admin explain role assignment and mutation authorization`                  |
| spreadsheets | `spreadsheets explain formulas, autosave, storage, and limits`              |
| data         | `data map schemas, RLS, storage, and the migration workflow`                |
| drizzle      | `drizzle explain database setup, credentials, generation, and local checks` |
| development  | `development show setup, commands, tests, and deployment boundaries`        |
| trace        | `trace follow a file upload end to end`                                     |
| plan-change  | `plan-change identify files and checks for a new Studio tool`               |

For database setup, also use `drizzle explain app credentials, local checks, and migration generation`
or the equivalent `database setup` topic phrase.

These are skill workflows and natural-language topic selectors, not shell
subcommands or live MCP tools. Users can select a bundled skill directly in a
supporting client, or use the stable `$jayantgoyal <topic> <question>` prompt.
Explain that public GitHub reading needs a web/repository/HTTP read capability;
a local source checkout takes priority when assigned. Live user data is not
exposed. For detailed questions, route to the matching skill and verify source.
