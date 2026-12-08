---
name: auth
description: Explain jayantgoyal Auth sign-in, registration, recovery, MFA, profile, callbacks, cookies, providers, logout, and integration with Studio/Admin. Use for this repo’s identity and session flows.
---

Start with [source access and evidence](../jayantgoyal/references/source-access.md).
Use an assigned checkout or read public GitHub source at one verified commit;
installation alone does not provide a repository connection. For additional
related documentation, use the [knowledge map](../jayantgoyal/references/knowledge-map.md).

# Auth

Read `docs/products/auth/README.md`, `flows-and-security.md`, and
`docs/shared-systems/authentication/cookie-and-return-contract.md`.
Inspect `apps/auth/web/src/proxy.ts`, `src/app/actions`, `src/lib/auth`, owning
account/entry components, and `packages/web/auth/src`.

Trace entry/recovery/provider callbacks and safe return validation, cookie mode
and promotion, live user verification, TOTP assurance, recent-sign-in rules,
recovery restriction, profile/avatar operations, and local/global logout as
relevant. Follow product redirect aliases into Auth rather than inventing a
second sign-in owner. Shared session helpers do not own Studio/Admin admission.
Distinguish authentication, MFA, product membership, capability and resource ownership.

Check actions independently authorize mutations and validate origins. Explain
production sibling-domain cookies versus local/Preview boundaries and no-store
responses. Inspect environment names through examples, never token values.
For UI consult styling: MFA inputs/QR are centered; disabling MFA is verified
before the switch changes. Return an ordered flow with source links and denial,
expiry, callback/recovery and return edge cases. This workflow does not log in,
change passwords, disable MFA, or inspect private accounts merely to explain code.
