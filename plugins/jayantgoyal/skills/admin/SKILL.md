---
name: admin
description: Explain jayantgoyal Admin CMS workspaces, Blog publication, user/role permissions, privileged API boundaries, and capability checks. Use for Admin implementation and authorization questions.
---

Start with [source access and evidence](../jayantgoyal/references/source-access.md).
Use an assigned checkout or read public GitHub source at one verified commit;
installation alone does not provide a repository connection. For additional
related documentation, use the [knowledge map](../jayantgoyal/references/knowledge-map.md).

# Admin

Read `docs/products/admin/README.md`, `routes-and-operations.md`, and the security
boundary guide. Inspect `apps/admin/web/src/proxy.ts`, `src/app`, `src/lib/access`,
access-control/user-access modules, Blog/Portfolio API helpers and navigation config.
Follow actual paths from the source tree rather than assuming helper suffixes.

Explain admission, MFA, live capability checks and per-endpoint authorization as
separate layers. Trace caller authorization before service-role use, dynamic
resource allowlists, payload validation, audit/atomic updates, concurrent-change
handling and safe errors. Role names alone do not prove effective permission.

For CMS trace Portfolio-owned contracts through Admin mutations, revalidation and
Portfolio's public queries. For Users/Roles trace role inheritance, explicit user
overrides, product admission, ownership/attribute restrictions and review/save
behavior. Read the current implementation before repeating older role catalogs.
The shared side-sheet and form contracts are in the styling workflow.

Return source-linked UI/API/data authorization paths and relevant denial cases.
Do not grant roles, change access, publish content, invoke deployment/provider
operations or read production accounts merely to answer a code question.
