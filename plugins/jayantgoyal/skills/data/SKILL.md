---
name: data
description: Explain jayantgoyal database ownership, Drizzle queries/schema, RLS, IAM capabilities, storage, transactions, and migration workflow. Use for repository data-contract questions without live database access.
---

Start with [source access and evidence](../jayantgoyal/references/source-access.md).
Use an assigned checkout or read public GitHub source at one verified commit;
installation alone does not provide a repository connection. For additional
related documentation, use the [knowledge map](../jayantgoyal/references/knowledge-map.md).

# Data And Storage

For setup, restricted credentials, pooling/TLS, generation and migration command
details, read the [Drizzle setup workflow](../drizzle/SKILL.md).

Read `docs/shared-systems/data/drizzle.md`, the data README, `schema-ownership.md`,
`schema-catalog.md`, and `docs/operations/security/README.md`.
Inspect `packages/integrations/database/src` maintained schema, exports,
authorization/RLS context, transactions and the owning product's call sites.
Use `drizzle` and `scripts/database` for the current application migration queue;
`supabase/migrations` is frozen legacy history. Snapshots under `supabase/schemas`
record deployed structure and do not prove current remote state by themselves.

Map ownership across private `foundation`, cross-product `iam`, private
`iam_private`, `studio`, and `portfolio`; verify object names in source. Distinguish
identity/product membership/capabilities from resource-specific authorization.
Trace request identity into restricted database access and RLS, grants, keys,
constraints/indexes, transaction boundaries, storage metadata/object permissions,
and elevated operations. Do not infer RLS is sufficient without its caller context.

Describe a requested table or workflow with owner, readers/writers, authorization,
validation, atomicity, cache/invalidation and failure behavior. Distinguish
maintained definitions, reviewed migration SQL and recorded snapshots.
For schema-change planning consult `AGENTS.md`: Drizzle generation owns new
application migrations, applied migrations are immutable, and remote applies
require the repository workflow and authorization. Do not reintroduce application
functions/triggers or suggest broad remote migration commands.

Reading schema code needs no database connection. Do not run linked database
tests, query production records, apply migrations or expose credentials merely
for explanation. If the user requests actual SQL/schema work, follow applicable
Supabase/Postgres skills and repository rules in that execution environment.
