---
name: styling
description: Explain or apply the jayantgoyal styling system, CSS and Tailwind ownership, themes, typography, shared components, responsive shells, side sheets, and accessibility. Use for design-system and UI consistency questions in this repo.
---

Start with [source access and evidence](../jayantgoyal/references/source-access.md).
Use an assigned checkout or read public GitHub source at one verified commit;
installation alone does not provide a repository connection. For additional
related documentation, use the [knowledge map](../jayantgoyal/references/knowledge-map.md).

# Styling And Components

Read `docs/shared-systems/design-and-brand/README.md`, the naming contract, and
applicable product UI conventions in `AGENTS.md`. Then inspect the actual style
imports, component implementation, variants and owning call sites. Documentation
alone does not establish which CSS declaration wins.

## Styling source map

| Responsibility                              | Source to inspect                                                                                                                                                    |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Shared application tokens, focus and motion | `packages/web/ui/src/styles/application-surface.css`                                                                                                                 |
| Notification palette and behavior           | `packages/web/ui/src/styles/notifications.css`, `packages/web/ui/src/components/sonner.tsx`                                                                          |
| Shared shell, headers, sidebars and sheets  | `packages/web/ui/src/components/application-shell.tsx`, `application-header.tsx`, `compact-page-header.tsx`, `sidebar-layout.tsx`, `sheet.tsx` in the same directory |
| Form controls                               | `field.tsx`, `select-field.tsx`, `combobox.tsx`, `date-field.tsx`, `month-field.tsx`, `dialog.tsx` in that component directory                                       |
| Theme lifecycle                             | `packages/web/ui/src/components/theme-provider.tsx`, `theme-menu.tsx`, owning client layout                                                                          |
| Tailwind foundations and product overrides  | `packages/web/tailwind-config`, owning `apps/<product>/web/src/app/globals.css`, client Tailwind config                                                              |
| Portfolio editorial palette and styling     | `apps/portfolio/web/src/app/editorial/00-theme-tokens.css`, other editorial styles, local components and root style imports                                          |
| Brand assets and metadata                   | `assets/brand/web`, `assets/brand/social`, `packages/web/brand`, `packages/foundation/identity`, `packages/web/seo`                                                  |

## Application styling contract

Studio, Admin and Auth share the application surface and shadcn/Radix component
family. Portfolio deliberately owns its editorial UI and must not import that
shell or application-surface stylesheet. Shared application body typography uses
Manrope and code uses IBM Plex Mono; verify font loading in the owning layout.
Use semantic CSS tokens and component variants; trace both light and dark scopes
and import order before recommending a color or spacing change.

The current shared header token is 3rem and footer is 3.0625rem; read these tokens
rather than introducing per-screen magic numbers. Desktop content scrolls inside
the shell; on phones the footer follows content. Side-sheet headers contain the
title and close control and align their divider with the application header.
Keep action instructions beside the action, avoid redundant subtitles, preserve
accessible names, and protect pending/unsaved edits. Check both the primitive and
owning sheet composition: not every local sheet uses identical state behavior.

Auth/Studio/Admin authored headings use title case, including hyphenated parts;
buttons, instructions and statuses use sentence case. Preserve user content.
Action results use the shared Sonner toaster; validation and recovery instructions
stay beside affected controls. Auth centers MFA code inputs and QR codes.

Check single focus ownership for composite fields, keyboard/focus restoration,
invalid states, reduced motion, contrast and touch targets. Shared standalone
controls use one 2px inset outline; embedded search fields must not add a second
ring. Studio mobile rules live in `studio-mobile.css`; verify real breakpoints,
safe-area behavior, 16px input text and component sizing in current source.

For “sheet”, distinguish the side-sheet UI covered here from Studio spreadsheets.
If a request spans both, inspect this workflow and the spreadsheet workflow.

Return a source-linked token/component map, current behavior and exact change
owners. If asked to implement, reuse the established primitives and validate
responsive, keyboard, light/dark and pending/error behavior in the affected UI.
Do not claim visual/browser validation from reading CSS alone.
