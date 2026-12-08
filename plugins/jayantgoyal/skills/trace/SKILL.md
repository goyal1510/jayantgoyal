---
name: trace
description: Trace a jayantgoyal feature, route, action, or visible label through components, state, handlers, authorization, data and failures. Use for end-to-end implementation and debugging-path questions.
---

Start with [source access and evidence](../jayantgoyal/references/source-access.md).
Use an assigned checkout or read public GitHub source at one verified commit;
installation alone does not provide a repository connection. For additional
related documentation, use the [knowledge map](../jayantgoyal/references/knowledge-map.md).

# Trace A Feature

Identify the owning product from its route, label or symbol; use the knowledge
map for its product guide. Search that client's source first, then follow imports
into contracts/packages. Route groups are not URL segments; `@/*` is client-local.

Build only the chain relevant to the question:

1. Route/layout/proxy and product entry conditions.
2. Component, form/control, hook, URL/state and pending/unsaved behavior.
3. Loader/server action/handler, parsing/validation and error mapping.
4. Live identity, assurance, product/capability/resource authorization.
5. Query/transaction/provider/storage and row/object policy.
6. Response, cache/revalidation, optimistic reconciliation, toast/field errors.
7. Existing tests and observable behavior they cover.

Read files; do not infer the chain from matching filenames. Distinguish redirects,
compatibility aliases and real owners. For bugs identify the earliest observed
contract mismatch and the smallest affected surface; separate hypotheses from
facts. Return the ordered trace with source links, trust boundaries and relevant
failure cases. Reading code does not establish a reproduced runtime bug or a
passing test. Do not turn an explanation into edits or live actions unasked.
