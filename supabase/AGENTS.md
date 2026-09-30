# Supabase task guidance

Ordinary Codex Cloud setup does not start Supabase and must not assume Docker,
native Postgres networking, or access to the canonical hosted project. Use unit
tests and the checked-in schema snapshots for routine application work.

Read `docs/shared-systems/data/README.md` and
`docs/shared-systems/data/schema-ownership.md` before database changes. Never
edit an applied migration. Keep `supabase/.temp` machine-local and do not put
access tokens, passwords, pooler URLs, or service-role keys in repository files.

`pnpm db:migrations:check` needs Supabase CLI authentication and public HTTPS
access to Supabase. It is read-only but is not part of Cloud setup.
`pnpm test:db:linked` creates and removes remote test data and requires explicit
authorization plus the three `DATABASE_TEST_*` values documented in
`.env.test.example`. Remote migration apply is never a normal Cloud task; use
the dedicated reviewed disposable-workdir workflow.
