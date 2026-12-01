# Design and brand

Jayant is the public person identity, while each product has its own
presentation. The repository/domain slug and `jg` mark remain technical and
visual identifiers rather than additional personal or umbrella-product names.
See the [naming contract](naming-contract.md) for the complete rules.

## Ownership

- `@jayantgoyal/identity` owns person/technical identity, product names,
  canonical hosts/origins, and development origins.
- `@jayantgoyal/web-brand` owns web labels, descriptions, title templates,
  social-preview records, and deployable asset paths.
- `@jayantgoyal/web-seo` owns complete root/page/article metadata and manifest
  builders.
- `assets/brand/web` is the canonical web favicon source.
- `assets/brand/social` is the canonical product social-preview source.
- `@jayantgoyal/web-ui` owns reusable application-surface components used by Studio,
  Admin, and Auth.
- Portfolio owns its public editorial component and stylesheet system.
- `@jayantgoyal/tailwind-config` owns shared web styling foundations.

Run `pnpm check:brand-assets` after changing canonical assets or deployable
copies. New clients should project the same identity foundation into their own
client-native asset formats rather than treating web paths as universal.

Shared components should encode stable behavior and accessibility, not erase
meaningful product identity. Promote a component only after reuse is real;
keep page-specific composition inside the owning client.

## Identity layers

| Layer                | Examples                                                  | Owner                    |
| -------------------- | --------------------------------------------------------- | ------------------------ |
| Identity foundation  | Person, technical namespace, products, origins/hosts      | `@jayantgoyal/identity`  |
| Web brand            | Titles, descriptions, social previews, asset paths        | `@jayantgoyal/web-brand` |
| Web URL              | Overrides, URL construction, normalization, host checks   | `@jayantgoyal/web-urls`  |
| Web SEO              | Root/page/article metadata and installable manifests      | `@jayantgoyal/web-seo`   |
| Application surface  | Sidebar, dialogs, inputs, navigation/loading primitives   | `@jayantgoyal/web-ui`    |
| Product presentation | Portfolio editorial system; Studio/Admin/Auth composition | Owning web client        |

The domain `jayantgoyal.com` identifies the public host family. It is not a
personal full name or product brand. Product display names come from shared
contracts, while route-specific copy remains product content.

## Shared UI extraction

A component belongs in `@jayantgoyal/web-ui` when multiple application-style web
clients need the same semantics, interaction, accessibility, variants, and
maintenance owner. A similar-looking page section stays local when content,
layout, or lifecycle differs. Portfolio deliberately does not depend on the
shared application shell.

Shared UI accepts product-owned navigation/data through explicit props. It
must not import product routes, permissions, or registries. Product clients
adapt their domain configuration into the shared presentation contract.

## Accessibility and interaction

### Application form controls

Studio, Admin and Auth use the shared shadcn/Radix component family in
`packages/web/ui`. `SelectField` provides short-list selection or a searchable
Combobox while retaining native form submission, required validation and empty
values. Use searchable selection for long account/category lists and timezones.
Hidden native fields are transport/validation controls, not a second visible UI.

Studio’s local `SearchField` owns the search icon, background, border and focus ring as one
surface. Its embedded Input has no separate border or background. Command
palette and Combobox search rows follow the same focus ownership, with space
reserved for the palette close button. The application-wide focus rule excludes
these inner inputs; standalone controls use one 2px inset focus outline.
Component ring shadows are suppressed while focused so they cannot add a second
outer indicator or extend into adjacent headers. Invalid fields retain a
failure-colored focus outline. Composite fields keep their own single indicator.

`DateField` combines an editable date or local-datetime input with a Calendar in
a Popover. Date-only values remain `YYYY-MM-DD`; local datetimes retain the
existing local time and the owning product performs timezone conversion.
`MonthField` uses a single button to show the selected month and opens a year
and month chooser. It returns `YYYY-MM`. Optional Scratchpad times remain
styled native time inputs and retain their saved IANA timezone. Free-form parsing tools keep text inputs rather than constraining
their accepted formats to calendar selections.

Radio-group cards provide mutually exclusive record-type and game-mode choices.
Checkboxes and switches use the existing shared primitives. Auth verification
codes use Input OTP with six numeric slots, paste and one-time-code autofill.
Field layout and input adornments are shared; product labels, rules and error
messages remain owned by each form. Portfolio retains its editorial controls
and stylesheet rather than importing the application surface. Its GitHub period
selector uses a local Radix Select control. Contact uses editorial text fields
in a compact single-column form.

Scratchpad tags and attachments support search while keeping selected items
visible. Expense record/budget deletion and Scratchpad card/board/status/tag
deletion use shared confirmation dialogs: Cancel receives initial focus, saves
cannot be repeated or dismissed while pending, and failed saves stay open.

Reusable components preserve keyboard operation, focus management, semantic
labels, reduced-motion behavior where applicable, contrast, and responsive
touch targets. Icons do not replace accessible text without a label. Loading,
empty, error, and disabled states are part of the component contract, not
optional page decoration.

## Asset change workflow

Product social previews use reviewed captures of the current application UI,
exported as 1200 × 630 JPEGs. Portfolio case-study screenshots live in its
`public/images` directory. Refresh captures after visible content or interface
changes; these files do not update automatically from the CMS. Increment the
social-preview version in `packages/web/brand/src/index.ts` when replacing them
so metadata points to a fresh image URL. Capture protected screens only with an
authorized account, and review them for private data before publication.

1. Update the relevant source in `assets/brand/web` or `assets/brand/social`.
2. Update each owning web client's deployable public copy and any special
   `src/app/favicon.ico` file.
3. Update manifest/metadata dimensions or types when the asset contract changes.
4. Run `pnpm check:brand-assets`, client metadata tests, and affected builds.
5. For a future native client, generate native formats from the identity source
   without treating web paths as a cross-platform API.

## Application shell and footer

Studio, Admin, and Auth's account pages use `ApplicationShell` and
`ApplicationSidebarFrame` for a shared viewport layout. On desktop, only page content
scrolls: the compact 49px footer stays visible and its divider meets the
sidebar account row. On phones the footer follows the page content instead
of reserving permanent viewport height. The sidebar brand row and content top bar share a 48px
height with the sidebar expanded or collapsed. Border colors, bottom-row
spacing, and compact account-menu triggers are shared across clients.
The outer shell clips overflow without becoming a scroll container. The page
scroll area is positioned to contain absolute form controls, preventing route
scroll restoration from shifting the header and footer away from the sidebar.

Admin workspaces, Account settings, and Studio working screens use
`CompactPageHeader` for the page title and actions.

`ApplicationFooter` displays a Portfolio credit and links to the canonical
Portfolio `/terms`, `/privacy`, `/cookies`, and `/contact` pages. Cookie
preferences is an action with an accepted/rejected/unset status icon. At narrow
container widths, Legal & privacy opens the same settings dialog with all links,
keeping the footer at 49px. Auth entry/recovery/logout pages reuse the footer;
Portfolio retains its own editorial footer and reuses only the policy links and
cookie-preference control.

The shared sidebar trigger is 36px tall with a 28px avatar and inset open/focus
rings. Mobile drawers show the name and dropdown arrow; only the collapsed
desktop rail hides them. Studio's signed-out drawer keeps its Sign in label.

Quick tools uses an icon rail on the right of the shared shell. Selecting an
icon slides its panel open beside the rail. Select the same icon again to
close it, or another icon to switch tools. The rail and panel sit within the page
content area, between the top bar and footer. Studio replaces the rail on phones
with a 44px floating bottom-right launcher beside the footer controls, clearing the phone safe area,
opening a full-width quick-tools sheet and keeping workspace
content full-width. The shell
owns selection, layout, and focus, while each
app supplies its tools and panel content. Tools place state-dependent actions
beside the close control through `QuickToolHeaderActions`; the body holds
instructions, forms, results, and errors. Studio's Sign in and Retry controls
use that header slot. Scratchpad supports inline board creation and selects
the new board for capture. Empty, signed-out, and failed quick-tool loads use
a centered status chip and muted explanation. Scratchpad keeps Add board
available during loading and retryable outages; a confirmed access denial
disables creation and explains why. Authorization lookup failures return 503,
distinct from a confirmed 403 membership denial. File Picker exposes upload and folder creation
in its header, including when there are no recent files. Workspace links close
Studio's panel after navigation. Studio offers Calculator, Scratchpad
Quick Capture, and File Picker. Admin offers the Blog Content Queue and
Publish Checks, which also run against unsaved changes inside the editor.
Auth's account pages show Recovery Readiness.

## Browser privacy choices

All four client roots mount `PrivacyControls` and import standalone `privacy.css`.
The anonymous `jg_privacy_v1` cookie records the consent format version, analytics
choice, and timestamp for 180 days. Exact production sibling hosts share it at
`jayantgoyal.com`; local and preview environments stay host-only. The store
re-checks on focus/visibility and every two seconds in visible tabs. Missing,
expired, malformed, and unsupported consent records never enable analytics.

Portfolio and Studio use `ConsentedAnalytics` instead of unconditional Google
scripts. The script is loaded only after opt-in, ad-related consent remains
denied, and application page-view metadata strips query strings/fragments.
Studio excludes private workspaces and authentication/API routes from the
analytics loader, even when optional analytics is accepted.
Withdrawal disables Google measurement and clears accessible Google Analytics
cookies without clearing authentication or workspace storage. Portfolio custom
events re-check live consent at send time. The dialog can always be reopened
from the footer and is independent of product-terms acceptance. Auth and Admin
do not load Google Analytics.

Policies use the existing Contact page for privacy requests and describe
purpose-based retention without inventing automatic deletion deadlines. Policy
pages reuse Blog's editorial header, serif headline, contents rail, reading
column and details rail. IAM stores versioned policy content; Admin manages drafts and publication. Public pages display only
the current effective policy, without an archive. Required releases trigger the shared review flow
across Studio, Admin and Auth, independently of browser cookie preferences.

## Cross-product navigation

Portfolio and Blog headers link directly to Studio. Blog remains part of
Portfolio's editorial navigation. Studio, Admin, and Account retain their own
product navigation without a global application grid.

The shared account menu opens Auth's `/account/security`. Admin and Account
menus include a direct Studio link; Auth entry pages and Admin's denied page
also provide Back to Studio. Account and logout continue to use Auth-owned
routes and existing shared-session contracts.

Studio and Account menus check `GET /api/apps` on opening and refocusing to
show Admin only for a live authenticated user with Admin entry access. Pending,
failed, malformed, aborted, or signed-out responses hide that link. The shared
UI receives product-owned links and loaders; the Auth package owns the access
hint reader. No identity lookup is added to public Portfolio rendering.

Auth's credentialed CORS remains restricted to trusted origins. Responses are
private/no-store and preserve refreshed session cookies. These links control
discovery only: Admin independently enforces admission, MFA, and capabilities.

## Notifications

All products import `toast` and `Toaster` from `@jayantgoyal/web-ui/sonner`.
The shared renderer owns icons, placement, close controls and light/dark colors
in `packages/web/ui/src/styles/notifications.css`: green success, blue information,
yellow warning and red error. Meaning is also conveyed by text and icons.
Plain messages use information styling. Notifications appear below the top bar;
mobile close controls have a 44px target. Default messages last 4.5 seconds,
warnings 6 seconds and errors 7 seconds. Loading messages remain until updated
or dismissed. Keep IDs when updating an existing message; use explicit duration
overrides only when the interaction requires them. Product roots do not override
the semantic palette. Field validation and page-load errors remain beside their
controls or content.
