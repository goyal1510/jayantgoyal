# Supabase

Supabase provides authentication, Postgres, Realtime, and Storage. The
canonical hosted project is `jayantgoyal` with reference
`orwfvyditlguqvxvztkw`; verify both before every linked operation.

## Ownership

| Schema        | Ownership                                                              |
| ------------- | ---------------------------------------------------------------------- |
| `foundation`  | Empty private legacy namespace                                         |
| `iam`         | Profiles, product/workforce access, roles, capabilities, policy, audit |
| `iam_private` | Empty private legacy namespace                                         |
| `studio`      | Studio workspaces, games, personalization, and file metadata           |
| `portfolio`   | Portfolio CMS, Blog, LinkedIn planning, and contact-abuse state        |

Canonical storage buckets are `studio-files`, `portfolio-assets`, and
`profile-avatars`. Code must select the intended schema explicitly, handle
every query error, and preserve RLS or an equivalent server authorization
boundary.

The current snapshots contain 51 application tables: 15 in `iam`, 22 in
`studio`, and 14 in `portfolio`. `foundation` and `iam_private` contain no application objects. See the [schema
catalog](schema-catalog.md) for table purpose, access model, permission views,
and Storage ownership.

## Repository sources

- `drizzle/*.sql` and `drizzle/meta`: new ordered changes, journal and schema checkpoints.
- `supabase/migrations/*.sql`: frozen historical migrations, never replayed by Drizzle.
- `supabase/schemas/foundation.sql`: empty legacy namespace snapshot.
- `supabase/schemas/iam.sql`: IAM tables and caller-filtered permission views.
- `supabase/schemas/iam_private.sql`: empty legacy namespace snapshot.
- `supabase/schemas/studio.sql`: Studio schema snapshot.
- `supabase/schemas/portfolio.sql`: canonical Portfolio schema snapshot.
- `supabase/schemas/storage-policies.sql`: application policies on provider-owned Storage.
- `supabase/config.toml`: local CLI services and Auth/API parity.

Never edit an applied migration. Historical migrations may contain historical
content and paths; current production data changes belong in a new reviewed
migration.

In particular, migration history contains experiments that were later rolled
back or decommissioned, including jobs, commerce, broader messaging, file
sharing, custom calculator templates, and media conversion. Their historical
`CREATE TABLE` statements do not make those current capabilities. Use the
canonical schema snapshots and current application code to determine what
exists now.

## Runtime access modes

| Mode                   | Credential                                     | Boundary                                                      |
| ---------------------- | ---------------------------------------------- | ------------------------------------------------------------- |
| Public content read    | Restricted Portfolio login assuming `anon`     | Public RLS policies and explicit selected columns             |
| User-owned workspace   | Verified session and restricted app login      | `auth.uid()` RLS plus route/object validation                 |
| Admin content write    | Authenticated Admin membership                 | Operation capability plus table/payload allowlists            |
| Service-role operation | Server-only secret key (`service_role` access) | Live user and capability authorization before client creation |
| Storage upload/read    | User/admin session or signed URL               | Bucket policy, object ownership, MIME/size/path validation    |

The service role bypasses RLS and is therefore never a substitute for an
authorization check. Portfolio and Auth do not use it.

## Safe workflow

1. Verify the authenticated account, project name, and project reference.
2. Run `pnpm db:migrations:check` and inspect local/remote history.
3. Review each proposed SQL statement, access policy, and data mutation.
4. For an approved remote apply, run `pnpm db:migrations:apply` from the local
   checkout. The Drizzle workflow checks history and serializes applies under
   a transaction lock; do not run a second Supabase migration apply.
5. After a successful apply, dump every application schema, review the diffs
   for schema-only content and secrets, and commit the refreshed snapshots with
   the migration.

`supabase/.temp` is machine-local state and must never be committed or copied
between environments. Remove any generated pooler URL after linked checks.

`pnpm test:db:linked` performs remote test writes as part of its boundary
verification. Run it only when the current task explicitly authorizes that
external mutation.

## Schema change definition of done

A database change is not complete until the SQL is reviewed, the exact linked
project is verified, migration history is inspected, the approved migration is
applied through the migration workflow, every affected schema snapshot is
refreshed and reviewed, generated pooler data is removed, application
contracts/tests pass, and the schema catalog and ownership page are updated.

## Data API settings and custom grants

The exposed schema list is `public`, `graphql_public`, `iam`, `studio`, and
`portfolio`; `foundation` and `iam_private` stay private. Schema exposure is a
separate setting from table privileges and RLS. A `PGRST106` response naming
only the two default schemas indicates configuration drift, not missing table
policies. Restore the intended list without pushing unrelated Auth settings.

Application tables deliberately use custom grants: public Portfolio content
is read-only for anonymous callers; IAM and Studio do not grant anonymous table
access. The Dashboard's custom-grants warning is not a request to apply
standard grants. The Dashboard counter counts only its standard state where
`anon`, `authenticated` and `service_role` each have SELECT/INSERT/UPDATE/DELETE;
it does not count selective custom access. A zero counter therefore does not
establish that API reads are unavailable. Do not select every table to clear
that warning or enable
blanket automatic exposure. Verify the actual role privileges, RLS and Data API
responses instead. Custom grants remain owned by reviewed migrations.

## Local parity

The local and hosted Data API configuration exposes `public`,
`graphql_public`, `iam`, `studio`, and `portfolio`.
`foundation` and `iam_private` remain private.

A fresh `supabase db reset` over the complete historical migration directory is
currently blocked by the oldest retained migration, which assumes predecessor
tables rather than creating them. Current-schema changes must therefore be
validated in a disposable local project reconstructed from the frozen Drizzle baseline and ordered migration
queue. Establishing a reset-safe baseline requires a separately reviewed
migration-history strategy; never edit already-applied history to hide this
drift. Auth redirects cover the four local web clients; anonymous sign-in and
TOTP configuration must remain aligned with the product flows they exercise.

## Drizzle schema and application data

Drizzle definitions own application table DDL and RLS policies. Reviewed custom
SQL in the same Drizzle migration queue owns grants, database roles and Supabase platform objects. Drizzle is the only apply
path for new changes; old Supabase history is retained as an immutable baseline.

Application business commands run in product-owned Drizzle transactions with
verified identity and live permissions. Supabase Auth, Storage and Realtime
retain their platform clients. RLS reads caller-filtered Drizzle views; product transactions own validation
and provisioning. No custom application database functions or triggers remain. See [Drizzle and Supabase](drizzle.md) for schema evolution,
credentials and verification commands.
