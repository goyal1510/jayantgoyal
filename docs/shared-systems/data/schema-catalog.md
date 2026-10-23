# Database schema catalog

This catalog describes the current canonical schema snapshots for the hosted
`jayantgoyal` Supabase project (`orwfvyditlguqvxvztkw`). Historical migrations
are not current APIs.

## Ownership summary

| Schema        | Tables | Owner             | Default access model                                      |
| ------------- | -----: | ----------------- | --------------------------------------------------------- |
| `foundation`  |      0 | Shared data layer | Private primitives                                        |
| `iam`         |     13 | Cross-product IAM | Intentional self/read RPCs; privileged service operations |
| `iam_private` |      0 | Cross-product IAM | Private RLS and trusted authorization helpers             |
| `studio`      |     22 | Studio            | Active membership, capabilities, and resource attributes  |
| `portfolio`   |     14 | Portfolio         | Selected public reads; capability-authorized Admin writes |

## Foundation

`foundation` contains no product data. Its three private helpers are
`uuid_v7`, `set_updated_at`, and `is_nonblank_text_array`. Product schemas may
depend on them; native or web clients do not query this schema.

## IAM

Supabase Auth owns credentials, identities, factors, refresh tokens, and
sessions. IAM owns ecosystem identity and authorization state.

| Table                            | Responsibility                                                      |
| -------------------------------- | ------------------------------------------------------------------- |
| `iam.profiles`                   | Canonical profile and lifecycle state for one `auth.users` identity |
| `iam.products`                   | Implemented product registry                                        |
| `iam.product_memberships`        | Product entry entitlement, validity, and revocation                 |
| `iam.workforces`                 | Operator-owned workforce boundary                                   |
| `iam.workforce_memberships`      | User affiliation and status in a workforce                          |
| `iam.roles`                      | Product- or workforce-scoped role definitions                       |
| `iam.capabilities`               | Exact `product.resource.action` operations                          |
| `iam.role_capabilities`          | Capabilities bundled by a role                                      |
| `iam.product_role_assignments`   | User role assignments within a product membership                   |
| `iam.workforce_role_assignments` | User role assignments within a workforce membership                 |
| `iam.policy_versions`            | Versioned product policy documents                                  |
| `iam.policy_acceptances`         | Acceptance of an exact policy version                               |
| `iam.access_audit_events`        | Append-only evidence for privileged access changes                  |

New Auth users receive an IAM profile and Auth membership only. Admin and
Studio access require explicit active memberships and assignments.
`admin.full_access` covers current product CRUD; workforce ownership transfer
is granted separately through `operations.owner`.

Caller-facing helpers are `has_product_access`, `has_capability`,
`list_my_capabilities`, and `count_my_sessions`. `set_admin_access` and
`revoke_admin_access` are service-role-only transactional commands that
re-authorize the actor and write an audit event.

`iam_private` contains the caller-bound and trusted predicates used by RLS, the
new-user provisioning trigger, and the active-game-participant check. It is not
part of the Data API schema list.

## Studio

### Expense Tracker

| Table                         | Responsibility                                              |
| ----------------------------- | ----------------------------------------------------------- |
| `studio.finance_accounts`     | Owned accounts, opening balances, icons and archive state   |
| `studio.finance_settings`     | Currency, default account, display and date preferences     |
| `studio.finance_categories`   | Separate nested income/expense category trees               |
| `studio.finance_transactions` | Exact integer amounts, account transfers, dates and notes   |
| `studio.finance_budgets`      | Monthly overall/category spending limits and income targets |

Composite owner foreign keys and validation triggers bind every account,
destination and category to the same owner, prohibit hierarchy cycles and
preserve category-kind/currency invariants. Account balances and category
actuals are derived by `finance_overview`; transfers are excluded from monthly
income and spending. `finance_backup` uses a single stable database snapshot.
The cash-denomination calculator tables and capabilities are removed.

### Personal boards

| Table                           | Responsibility                                                 |
| ------------------------------- | -------------------------------------------------------------- |
| `studio.scratchpad_boards`      | Owned boards and protected default board                       |
| `studio.scratchpad_statuses`    | Custom ordered board statuses                                  |
| `studio.scratchpad_tags`        | Board-owned tags, icons, colors and order                      |
| `studio.scratchpad_card_tags`   | Multiple tag relationships per card, scoped to board and owner |
| `studio.scratchpad_links`       | HTTP(S) links attached to owned cards                          |
| `studio.scratchpad_attachments` | Relationships to existing owned File Manager documents         |
| `studio.workspace_preferences`  | Account-scoped File Manager and Scratchpad views               |

`studio.scratchpad_entries` contains the board/status assignment, title,
content, order, archive state and optional `due_date`, `due_time` and
`due_timezone` fields. Card-tag relationships allow several tags per card.
Composite foreign keys retain one board and owner across cards, statuses and
tags, and one owner across cards and files. `save_scratchpad_card` saves
content, tags, deadlines, links and attachments atomically and checks the
previous update timestamp. Removing a tag removes its relationships and keeps
cards. Date-only deadlines have no clock time or zone; timed deadlines retain
their named time zone.

The owned card/status/tag/card-tag/link/attachment tables are published through
Realtime. Attachment relationships do not duplicate file bytes or change
File Manager ownership. Settings reads omit cards and document lists.

### Files

| Table                         | Purpose                                                    |
| ----------------------------- | ---------------------------------------------------------- |
| `studio.file_entries`         | User-owned file/folder paths, metadata, and deletion state |
| `studio.file_type_categories` | Shared MIME/type classification                            |

File bytes live in the private `studio-files` bucket under the user's ID
prefix. Directories have no Storage object. Client-callable helpers bind the
requested user to `auth.uid()`. Copy, move, upload, and delete object
operations use the Storage API.

### Games and personal workspaces

| Table                              | Purpose                                           |
| ---------------------------------- | ------------------------------------------------- |
| `studio.game_sessions`             | Room, game, state, turn, host, status, and winner |
| `studio.game_session_participants` | User/seat/symbol state in a session               |
| `studio.game_session_moves`        | Ordered action payload and resulting state        |
| `studio.game_session_results`      | Final outcome and summary                         |
| `studio.typing_test_results`       | User typing speed and accuracy history            |
| `studio.scratchpad_entries`        | Realtime user-owned text or code content          |
| `studio.tool_favorites`            | Unique favorite tool keys per user                |
| `studio.tool_history`              | Recent user tool use                              |

`game_session_status` is `waiting`, `active`, `completed`, or `abandoned`.
`record_game_action` locks the session, validates capability, participant,
turn, ordering, next participant, winner, and result, then commits the
transition atomically. `scratchpad_entries` is explicitly published through
`supabase_realtime`.

Studio tables do not grant persistence to `anon`. Authenticated operations
require an active Studio membership/capability and then apply ownership or
participant attributes through RLS.

## Portfolio

### Presentation and editorial data

| Table                                                    | Purpose                                                                                    |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `portfolio.hero`, `portfolio.about`, `portfolio.contact` | Singleton public presentation records                                                      |
| `portfolio.education`, `portfolio.experience`            | Ordered professional history                                                               |
| `portfolio.certificates`                                 | Credentials and supporting assets                                                          |
| `portfolio.skill_categories`, `portfolio.skills`         | Grouped skill evidence                                                                     |
| `portfolio.work`                                         | Work summaries, links, images, and case studies                                            |
| `portfolio.nav_items`                                    | Ordered public section navigation                                                          |
| `portfolio.section_content`                              | Presentation copy and named chrome labels for known sections, including Home and Analytics |
| `portfolio.blog_posts`                                | Portfolio-owned Blog publication and editorial content                                  |
| `portfolio.linkedin_posts`                               | Private LinkedIn queue and publication lifecycle ledger                                    |

Public policies expose only the intended visible data. Admin reads use
`portfolio.content.read`; create, update, and delete are independent
capabilities. The same operation split protects `portfolio-assets` mutations.

`portfolio.experience` stores nullable `start_date`/`end_date` dates and a
non-null `count_in_experience` boolean (default false). Included intervals
require a finite start date; end dates are inclusive and cannot precede the
start. Null starts are retained only for unconfirmed historical periods.
`portfolio.experience_total()` is a deliberately public read-only RPC: its only
output is `total_months`. The stable security-definer function has a fixed empty
search path, no arguments, and explicit EXECUTE grants rather than PUBLIC
execution. It aggregates
all included intervals, even hidden career entries, without publishing those
records. Overlaps count once, gaps and future days do not count, and ongoing
work accrues through the UTC date. The function performs no mutations and returns no career records.
Direct career reads retain visibility RLS; Admin mutations retain capability
checks. The local SQL regression is `supabase/tests/portfolio-experience.sql`
and must run only against a disposable local database.

The LinkedIn ledger has no anonymous grants or public-read policy. Authenticated
operators use the existing Portfolio read/create/update capabilities. Rows are
retained across replacement and deletion so the publication record is durable;
planned timestamps do not imply an automatic scheduler.

`save_section_presentation` atomically saves presentation and navigation data.
Case-study and JSON helper functions enforce the Portfolio contract at the
database boundary.

### Contact abuse state

`portfolio.contact_rate_limits` stores a secret-keyed hash, request count, and reset
time. `consume_contact_rate_limit` performs the atomic public contact decision;
the endpoint fails closed when it is unavailable.

## Storage buckets

| Bucket             | Visibility               | Owner     | Current use                                        |
| ------------------ | ------------------------ | --------- | -------------------------------------------------- |
| `studio-files`     | Private                  | Studio    | User-owned File Manager objects                    |
| `portfolio-assets` | Public read, Admin write | Portfolio | Work, credential, Blog cover, and Resume assets |
| `profile-avatars`  | Private                  | IAM/Auth  | User avatar uploads under user-ID prefixes         |

Bucket policies and application validation are both required. A public bucket
does not authorize uploads. Uploads must validate owner, path, MIME type, size,
and final metadata.

## Current versus historical objects

The retired `jg_account` and `jg_app` schemas no longer exist. Older migrations
also contain jobs, commerce, messaging, file sharing, custom calculator
templates, and media conversion that were later removed. Do not revive those
objects by assumption; future capabilities require current product design and
new reviewed migrations.

During the Blog rollout, `portfolio.writing_posts` is a temporary security-invoker
view of `portfolio.blog_posts`; the `writing` section copy remains available to
the previous deployment. Both are removed after the new deployment is verified.
