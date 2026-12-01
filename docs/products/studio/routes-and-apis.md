# Studio routes and APIs

This page catalogs Studio's route tree by access and capability. Route groups
such as `(protected)` do not appear in public URLs.

## Public discovery and utility pages

| Route               | Purpose                                    |
| ------------------- | ------------------------------------------ |
| `/`                 | Studio home and featured inventory         |
| `/products`         | Complete product catalog                   |
| `/products/[slug]`  | Product detail generated from inventory    |
| `/tools`            | Tool catalog                               |
| `/terms-conditions` | Studio account terms                       |
| `GET /llms.txt`     | Generated product/tool/game discovery text |

Retired Weather, GitHub Stats, Calculator Builder, and Activity Tracker page
and product-detail URLs redirect to `/products`; their removed API routes
return 404.

All 79 `/tools/<category>/<slug>` pages are listed in the [capability
catalog](capability-catalog.md) and generated into Studio's sitemap. The proxy
and client AuthGate must classify the same public routes.

## Account workspace pages

| Route                       | Capability                                                         |
| --------------------------- | ------------------------------------------------------------------ |
| `/expenses`                 | Compatibility redirect to `/expenses/dashboard`                    |
| `/expenses/dashboard`       | Monthly totals, spending breakdown and record create/edit sheets   |
| `/expenses/accounts`        | Account balances and account management                            |
| `/expenses/categories`      | Nested income/expense category management                          |
| `/expenses/budgets`         | Monthly budget planning and income targets                         |
| `/expenses/settings`        | Currency, default account, display preferences and backup          |
| `/trash/[[...path]]`        | Preview deleted files, browse deleted folders and restore them     |
| `/files/[[...path]]`        | Private file/folder tree                                           |
| `/spreadsheet`              | Private spreadsheet list and search                                |
| `/spreadsheet/new`          | Create a blank spreadsheet                                         |
| `/spreadsheet/[workbookId]` | Open an owned native workbook document                             |
| `/scratchpad`               | Personal Kanban boards; `?board=<id>&card=<id>` opens a saved card |
| `/scratchpad/settings`      | Board, status, tag and due-time preferences                        |

## Game pages

| Game                | Base route                   | Online room route                            |
| ------------------- | ---------------------------- | -------------------------------------------- |
| Hub                 | `/games`                     | —                                            |
| Chess               | `/games/chess`               | `/games/chess/room/[roomCode]`               |
| Connect Four        | `/games/connect-four`        | `/games/connect-four/room/[roomCode]`        |
| Dare X              | `/games/dare-x`              | `/games/dare-x/room/[roomCode]`              |
| Ludo                | `/games/ludo`                | `/games/ludo/room/[roomCode]`                |
| Memory Match        | `/games/memory-match`        | `/games/memory-match/room/[roomCode]`        |
| Rock Paper Scissors | `/games/rock-paper-scissors` | `/games/rock-paper-scissors/room/[roomCode]` |
| Tic Tac Toe         | `/games/tic-tac-toe`         | `/games/tic-tac-toe/room/[roomCode]`         |
| Typing Speed        | `/games/typing-speed`        | —                                            |
| Wordle              | `/games/wordle`              | `/games/wordle/room/[roomCode]`              |

Game pages require an account. Unauthenticated page requests can reach the
layout for SEO-safe rendering, but the AuthGate replaces protected content
with an Auth entry CTA.

## Auth compatibility and internal pages

| Route              | Status                                                        |
| ------------------ | ------------------------------------------------------------- |
| `/welcome`         | Redirect to Auth welcome with `redirect` return path          |
| `/forgot-password` | Redirect to Auth forgot-password                              |
| `/mfa-verify`      | Redirect to Auth MFA                                          |
| `/auth/callback`   | Compatibility callback exchange                               |
| `/reset-password`  | Compatibility completion for previously issued recovery links |
| `/loader-preview`  | Internal visual loading preview; not a product capability     |

## Account APIs

| Methods and route                | Access                     | Operation                      |
| -------------------------------- | -------------------------- | ------------------------------ |
| `GET /api/account/init`          | auth-aware/exempt          | Initialize profile/terms state |
| `POST /api/account/accept-terms` | authenticated/exempt       | Record terms acceptance        |
| `DELETE /api/account/delete`     | authenticated current user | Delete the caller's account    |

The init and terms endpoints are exempt from prior terms acceptance. For users
with a verified factor, both require completed MFA before returning account data
or accepting terms.

## Expense Tracker APIs

| Methods and route         | Operation                                                                |
| ------------------------- | ------------------------------------------------------------------------ |
| `GET /api/finance`        | Owned monthly overview, filtered/paginated records, budgets and settings |
| `POST /api/finance`       | Allowlisted owned account/category/record/budget/settings mutations      |
| `GET /api/finance/export` | Full owned JSON backup; refuses oversized exports rather than truncating |

Old `/calculator/:path*` pages redirect to `/expenses`; the old calculator API
handlers are removed. Finance APIs are protected and use the caller’s RLS
session. Transfers and category ancestry are validated by database constraints
and Drizzle transaction validation.

## File Manager APIs

| Methods and route                   | Operation                                                                                                                                   |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/files`                    | List directory contents; `?recent=1` lists up to 30 owned files; `?trash=1&path=/` lists owned Trash, optionally scoped to a deleted folder |
| `GET /api/files/[id]`               | Read owned active metadata/detail; `?trash=1` previews owned deleted files with a 60-second signed URL                                      |
| `PATCH /api/files/[id]`             | Rename/update owned metadata                                                                                                                |
| `DELETE /api/files/[id]`            | Trash an owned file/folder and its descendants                                                                                              |
| `POST /api/files/[id]/restore`      | Atomically restore owned metadata and its deleted children                                                                                  |
| `POST /api/files/folder`            | Create an owned directory path                                                                                                              |
| `POST /api/files/[id]/copy`         | Copy an owned object/tree                                                                                                                   |
| `POST /api/files/[id]/move`         | Move an owned object/tree                                                                                                                   |
| `POST /api/files/upload/signed-url` | Validate metadata and create signed upload target                                                                                           |
| `POST /api/files/upload/complete`   | Verify uploaded object and finalize metadata                                                                                                |

File APIs authorize the current user, validate paths/conflicts, coordinate
`studio.file_entries` with `studio-files`, and remove storage objects
when a partially completed operation must be rolled back.

## Scratchpad and tool APIs

| Methods and route         | Operation                                                                       |
| ------------------------- | ------------------------------------------------------------------------------- |
| `GET /api/scratchpad`     | Owned board page, statuses, tags, deadlines, links, attachments and preferences |
| `POST /api/scratchpad`    | Allowlisted board/structure/card mutations, with version checks                 |
| `GET /api/preferences`    | Read owned File Manager or Scratchpad preferences                               |
| `POST /api/preferences`   | Save validated account-scoped workspace preferences                             |
| `GET /api/tools/usage`    | Read favorites when signed in                                                   |
| `POST /api/tools/usage`   | Favorite or record usage                                                        |
| `DELETE /api/tools/usage` | Remove favorite/history state                                                   |
| `GET /api/typing-test`    | List owned typing results                                                       |
| `POST /api/typing-test`   | Save an owned result                                                            |

`/api/tools/usage` is auth-aware public: anonymous tool use is allowed, while a
verified account can persist personalization.

## Online game APIs

| Methods and route                                      | Operation                          |
| ------------------------------------------------------ | ---------------------------------- |
| `GET /api/games/sessions`                              | Read a joinable/joined room        |
| `POST /api/games/sessions`                             | Create a room and host participant |
| `POST /api/games/sessions/[roomCode]/join`             | Join a valid room as current user  |
| `POST /api/games/sessions/[roomCode]/moves`            | Generic validated move transition  |
| `POST /api/games/chess/[roomCode]/moves`               | Chess legal move                   |
| `POST /api/games/dare-x/[roomCode]/actions`            | Dare X action                      |
| `POST /api/games/ludo/[roomCode]/actions`              | Ludo dice/token action             |
| `POST /api/games/memory-match/[roomCode]/flips`        | Memory Match flip                  |
| `POST /api/games/rock-paper-scissors/[roomCode]/moves` | RPS selection                      |
| `POST /api/games/tic-tac-toe/[roomCode]/moves`         | Tic Tac Toe move                   |
| `POST /api/games/wordle/[roomCode]/guesses`            | Wordle guess with server seed      |

Connect Four uses `POST /api/games/sessions/[roomCode]/moves`; there is no
game-specific Connect Four route file. All actions still verify active
membership and current session state before recording the transition.

## Discovery and machine-readable routes

| Method and route                            | Purpose                              |
| ------------------------------------------- | ------------------------------------ |
| `GET /.well-known/agent-skills/index.json`  | Machine-readable Studio skills index |
| `GET /.well-known/api-catalog`              | Studio API capability catalog        |
| `GET /.well-known/mcp.json`                 | MCP discovery metadata               |
| `GET /.well-known/oauth-protected-resource` | OAuth protected-resource metadata    |
| `GET /.well-known/openid-configuration`     | OpenID discovery metadata            |
| `GET /robots.txt`                           | Robots policy                        |

Discovery output must describe implemented and safely exposed capabilities; it
must not advertise private APIs as anonymous or imply unimplemented services.

## Request policy sequence

```text
Static/zero-cost path
  → immediate pass-through

Public page
  → skip Auth when there is no session cookie
  → verify identity and assurance before showing signed-in controls
  → render public content even when MFA is pending

Protected/API request
  → shared cookie detection
  → Supabase getUser()
  → MFA guard
  → recovery guard
  → route guard
  → terms guard
  → verified route handler or page
```

When adding a route, update this catalog and every executable classifier that
applies. A page's route group name alone does not define its public policy.

## Spreadsheet API

`GET /api/spreadsheet` lists the 100 most recently modified owned native
spreadsheet files. `GET /api/spreadsheet?id=<uuid>` downloads and validates a
private native document. `POST /api/spreadsheet` saves a document of up to 2 MB
using the previous database revision as an optimistic concurrency check. A stale
revision returns 409; the editor retains its unsaved changes. The existing
`studio.files` capabilities and individual overrides apply. See the
[spreadsheet contract](spreadsheet.md) for storage and format limits.

`/spreadsheet-lab` is a development-only synthetic preview; it returns 404 in
production and does not bypass authentication for cloud operations.
