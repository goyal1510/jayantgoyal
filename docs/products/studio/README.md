# Studio

Studio is Jayant's product catalog, browser-utility collection, game hub, and
personal workspace at
[studio.jayantgoyal.com](https://studio.jayantgoyal.com). The current client is
`apps/studio/web`, workspace `@jayantgoyal/studio-web`, running locally on port 3001.

## Product boundary

Studio owns four kinds of experience:

- public discovery of implemented products and capabilities;
- public developer utilities;
- account-owned productivity workspaces;
- local/computer and realtime room-based games.

It does not own credential entry, Portfolio editorial content, or access
administration. Auth owns account entry/security. Portfolio owns Blog even
when Studio links to it. No commerce surface is currently implemented.

Studio uses product-owned navigation and its account menu. Account opens
Auth-owned security settings; Admin appears only after a successful live
access check for an authenticated user. Blog and Portfolio remain available
through Portfolio's editorial site and the shared footer credit. Destination
applications retain their own authorization checks. See the
[shared navigation contract](../../shared-systems/design-and-brand/README.md).

Expense Tracker creates and edits records in a dashboard side sheet, full-screen
on phones. Amount comes first; the calculator keypad and optional note expand
on request. Save stays visible while fields scroll, pending writes block
repeat submission/dismissal, and unsaved edits require a discard decision.
Scratchpad uses the same sheet layout with title and content first, optional
status, tags, due date and attachment controls below, and discard protection.
Links and the code format are available under More card options. Switching
detail panels retains the unsaved values. Card menus retain
status movement alongside drag-and-drop without a repeated status select.
File Manager uses labelled icons for folder creation and uploads on phones,
with visible button text retained on wider screens. Files and Trash have separate sidebar routes, including deleted-folder browsing and preview/restore controls. Text previews render escaped content with a 2 MiB limit, PDFs use temporary blob frames, and preview object URLs are revoked on close or file changes. Both list and grid views
work on phones; search filters the currently displayed folder. Game pages use compact
headings with actions beside the title. Mobile action buttons show icons with accessible names; game choices and input values retain visible labels. Play areas and history use flat sections instead of nested cards. Chess uses square tracks and shared Chessnut artwork in both modes (Apache 2.0; license and attribution accompany the assets). Ludo rooms show the board, dice, turn status, colored player progress and 44px alternative token controls on phones.

Expense Tracker keeps export and the spending breakdown under Record options.
The breakdown opens in a separate side sheet and can filter the record register
by a spending group. Tic Tac Toe exposes Local, Computer and Online mode controls;
setup changes apply when a match starts, and move history collapses on phones.

File Manager, Scratchpad, Expense Tracker, and individual tools use compact
titles with their primary actions beside them. File Manager places upload and folder creation
above the file list. Scratchpad shows the active board name, board switcher,
and card creation above the board. Expense Tracker keeps the month selector
beside the title on monthly views. Individual tools put a star-only Favorite control beside the
title and keep instructions with the tool content.

On phones, Studio gives the page its full width and opens quick tools from a
44px floating bottom-right button in a full-width sheet. The button sits beside
the footer controls, clears the phone safe area and hides while editing to keep
input/results clear.
A dropdown in the sheet header switches tools without adding rows of buttons;
the first tool opens by default. The desktop icon rail remains available.
Page gutters are 12px (8px for the fuel calculator), page titles are 20px,
and card titles and padding use a compact 16px / 12px scale. Catalog headings
use 24px and the home hero uses 30px. Inputs retain 16px text. Tool references
are collapsed disclosures. Text workbenches switch between Input and Result on
phones while showing both editors on desktop; values survive switching. The
tool catalog uses a category selector on phones and retains category chips on
larger screens. Search promotes matching destination titles above fuzzy results.
Scratchpad provides a mobile column selector with snapping lanes. Spreadsheet
headers prioritize the document name and retain accessible save controls/status.

Studio uses the shared application shell, responsive footer, aligned
sidebar dividers, and account controls described in the
[shared layout contract](../../shared-systems/design-and-brand/README.md#application-shell-and-footer).

## Implemented surface

The current web route tree contains product discovery, 79 utility pages, nine
games, and three account workspaces. The public
utility collection has 79 tool pages in 11 categories. Game Hub has nine games,
eight with online-room support. Exact current inventories are documented in:

- [capability catalog](capability-catalog.md): products, tools, games, and
  account workspaces;
- [routes and APIs](routes-and-apis.md): every page/handler, access class, and
  grouped API behavior.

Runtime registries remain executable sources of truth:

- `src/lib/config/studio-inventory.ts`: product cards and detail pages;
- `src/lib/config/studio-surfaces.ts`: named product surfaces;
- `src/lib/config/hub-config.ts`: application navigation;
- `src/lib/games/config.ts`: game modes and online readiness;
- `src/lib/tools/tools.ts`: aggregated utility registry.

Tests assert alignment among inventory, routes, navigation, SEO content, and
presentation. Documentation explains the meaning and flow; it does not replace
those runtime registries.

## Access model

Public pages are classified both in `src/proxy.ts` and
`src/components/auth/auth-gate.tsx`. Public catalog/tool routes render without
a full identity lookup when possible. Account workspaces render a sign-in CTA
or require a verified session. APIs have a separate policy: zero-cost public,
auth-aware public, or protected.

For authenticated requests the proxy:

1. strips client-supplied internal headers;
2. resolves the shared session cookie and calls Supabase `getUser()`;
3. evaluates current Studio product membership;
4. checks TOTP assurance when a factor exists;
5. confines recovery-mode sessions to reset behavior;
6. checks versioned terms acceptance for protected APIs;
7. forwards verified user headers and refreshed cookies.

Auth owns the resulting login, forgot-password, and MFA UI. Studio aliases
redirect there with a validated return target.

## Capability architecture

Public utilities are mostly browser-local and retain their UI/logic under the
Studio client. Tool favorites are persisted for signed-in users. The current UI does not
record or load recent tool history.

Account workspaces use Studio-owned API routes and capability-aware `studio`
RLS:

- Expense Tracker: exact account balances, income/expenses/transfers, nested categories,
  monthly budgets, account preferences, and a full JSON backup;
- File Manager: Drizzle metadata transactions plus private Storage objects and signed uploads;
- Sync Scratchpad: private Kanban boards, custom status columns and multiple tags, note/code cards,
  links, direct uploads shared with File Manager, drag-and-drop, preferences, and Realtime updates;
- Game Hub: sessions, participants, ordered moves, results, and typing scores;
- Tool usage: favorites and bounded recent history.

## Dependencies

The [spreadsheet workspace](spreadsheet.md) provides a native Univer grid, formulas,
private cloud save and reopen, and File Manager integration. Its compact header
shows the editable document title and save status.

Studio consumes `@jayantgoyal/web-auth`, `@jayantgoyal/web-brand`, `@jayantgoyal/web-urls`,
`@jayantgoyal/web-seo`, `@jayantgoyal/web-ui`, shared Tailwind, and tooling
configuration. Studio product rules, game engines, file operations,
finance, and tool metadata remain inside Studio because another product
does not consume those domains.

## Environment and security

`apps/studio/web/.env.example` owns Supabase, shared Auth/session, application
origins, and Wordle seed. The service-role key is
server-only and used by independently authorized account deletion and online
game coordination routes. Those handlers authenticate the current user and
validate room membership/state before elevated access; ordinary workspace
operations use the user's RLS-bound session.

Private files use signed upload/complete flows and the `studio-files` bucket.
Online game actions validate session membership, turn/order rules, and current
state before the Drizzle transaction records an action. Provider secrets and the
Wordle seed secret must never reach client bundles.

## Change checklist

For a public surface, reconcile the product/surface/tool registry, route page,
navigation, command palette, proxy, AuthGate, metadata, JSON-LD/breadcrumb,
sitemap, API cost class, and tests. For an account capability, also update RLS,
API authorization, data catalog, failure behavior, and operational signals.

## Workspace database contract

Expense Tracker owns accounts, transactions, categories, monthly budgets and
settings in the `studio` schema. IAM grants the exact finance CRUD capabilities.
Scratchpad owns boards, statuses, tags, cards, links and relationships to
owned File Manager documents. File trash/restore is atomic and directory rows
use the `inode/directory` reference category.

Coordinate workspace schema/API changes with deployment of every consuming
client. Use the approved migration workflow and refresh hosted schema snapshots
after application. A code build alone does not upgrade the database.

The local PostgreSQL regression runner is
`pnpm test:db:local:studio`. It creates a disposable
Unix-socket-only cluster from the hosted snapshots, seeds isolated fixtures,
checks ownership/atomic saves/balances/recovery, and
removes its test records and cluster. It requires PostgreSQL 15 executables;
`STUDIO_TEST_POSTGRES_BIN` can select their directory. It never connects to the
linked project.

## Policy review

Required Terms and notices are read live from IAM releases; no code constant or
long-lived `terms_accepted` cookie can bypass a new version. `/api/policies`
serves the shared review dialog and records exact reviewed IDs. Protected APIs
check current acceptance; policy review itself remains accessible. The legacy
`/terms-conditions` URL redirects to Portfolio `/terms`, which displays only the current policy.
