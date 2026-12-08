---
name: portfolio
description: Navigate jayantgoyal Portfolio pages, CMS content, Blog and Work publication, contact, analytics, SEO, and shared Admin contracts. Use for Portfolio implementation and content-flow questions.
---

Start with [source access and evidence](../jayantgoyal/references/source-access.md).
Use an assigned checkout or read public GitHub source at one verified commit;
installation alone does not provide a repository connection. For additional
related documentation, use the [knowledge map](../jayantgoyal/references/knowledge-map.md).

# Portfolio

Read `docs/products/portfolio/README.md` and `routes-and-data-flows.md` beside it.
Use `apps/portfolio/web/src` for editorial routes, components, style and loaders;
use `apps/portfolio/contracts/src` for the CMS validation/select/publication contract.
Inspect `src/lib/portfolio`, `src/lib/blog`, `src/lib/contact`, `src/lib/analytics`,
`src/lib/seo`, `src/app`, and relevant tests according to the feature.

Trace canonical CMS loading, required versus optional records, visibility and
publication filters, caching/revalidation, view-model mapping and failure states.
There is no duplicated static CMS fallback. Admin is a writer of Portfolio-owned
contracts; follow both clients when tracing publication. Work/Blog content,
legal policies, Resume delivery, contact rate limiting/email, GitHub and aggregate
analytics have different provider/data boundaries; inspect the relevant one.

For public surfaces follow metadata, canonical/Open Graph, structured data,
sitemap, robots and agent-discovery behavior. Portfolio owns its editorial
components rather than the shared application shell. Credentials/account entry
belong to Auth. Never interpret unpublished CMS records as public just because
Admin can read them. Return routes, owner files, data path, cache/error behavior,
relevant checks and source links; do not access real contact submissions.
