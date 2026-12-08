---
name: studio
description: Navigate jayantgoyal Studio inventory, utilities, games, File Manager, Scratchpad, expenses, spreadsheet entry points, and account workspace authorization. Use for Studio capability and implementation questions.
---

Start with [source access and evidence](../jayantgoyal/references/source-access.md).
Use an assigned checkout or read public GitHub source at one verified commit;
installation alone does not provide a repository connection. For additional
related documentation, use the [knowledge map](../jayantgoyal/references/knowledge-map.md).

# Studio

Read `docs/products/studio/README.md`, `capability-catalog.md`, and
`routes-and-apis.md`. Source lives in `apps/studio/web/src`.
Start catalog/navigation discovery from executable registries:

- `src/lib/config/studio-inventory.ts`: products and discovery cards.
- `src/lib/config/studio-surfaces.ts`: named surfaces and access metadata.
- `src/lib/config/hub-config.ts`: navigation.
- `src/lib/games/config.ts`: games, modes and room readiness.
- `src/lib/tools/tools.ts`: tool catalog and category modules.

Do not hardcode catalog totals. Follow the owning route/component and state hook
into handlers, shared session helpers, database/storage or provider code.
Distinguish public browser-local utilities, auth-aware/public APIs, account-owned
workspaces and room-based games. Check proxy and AuthGate together with endpoint
authorization; menu visibility is not permission. Trace product membership,
policy acceptance and MFA when relevant.

For Files inspect signed upload/complete, paths, metadata/storage consistency,
trash/restore and private object access. For Scratchpad inspect boards/statuses,
tags/cards/attachments, optimistic or realtime state and unsaved-edit behavior.
For finance inspect balances, transfers, categories, budgets and exact amount
handling. For games inspect room membership, ordered turns and state transitions.
For native spreadsheet engine/persistence use the dedicated spreadsheet workflow.

For new public features map synchronized registry/navigation/route/proxy/AuthGate,
SEO/sitemap/API-cost classification and tests. Return a scoped feature inventory
or end-to-end trace with source links and current limitations. No live workspace
records or game actions are exposed by these skills.
