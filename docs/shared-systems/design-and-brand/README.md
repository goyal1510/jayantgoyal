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
these inner inputs; standalone inputs retain their own focus indicator.

`DateField` combines an editable date or local-datetime input with a Calendar in
a Popover. Date-only values remain `YYYY-MM-DD`; local datetimes retain the
existing local time and the owning product performs timezone conversion.
`MonthField` selects `YYYY-MM` without manufacturing a calendar day. Optional
Scratchpad times remain styled native time inputs and retain their saved IANA
timezone. Free-form parsing tools keep text inputs rather than constraining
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
