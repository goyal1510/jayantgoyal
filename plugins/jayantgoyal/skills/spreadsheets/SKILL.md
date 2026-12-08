---
name: spreadsheets
description: Explain jayantgoyal Studio spreadsheets, Univer grid and themes, formulas, native documents, autosave, revision conflicts, File Manager integration, permissions, and feature limits. Use for spreadsheet workspace implementation questions.
---

Start with [source access and evidence](../jayantgoyal/references/source-access.md).
Use an assigned checkout or read public GitHub source at one verified commit;
installation alone does not provide a repository connection. For additional
related documentation, use the [knowledge map](../jayantgoyal/references/knowledge-map.md).

# Spreadsheets

Read `docs/products/studio/spreadsheet.md` and the Studio route/API guide.
Inspect these areas under `apps/studio/web/src`:

- `app/(protected)/spreadsheet`: list and workbook routes.
- `components/spreadsheet`: editor/grid lifecycle, title/save status, theme,
  cloud-save hooks, navigation flushing and lab UI.
- `lib/spreadsheet/engine/adapter.ts` and engine adapters: SDK boundary,
  lifecycle, headless behavior and theme integration.
- `lib/spreadsheet/document.ts`, `autosave.ts`, `functions.ts`,
  `compatibility/formula-cases.ts` and tests: envelopes, bounds, scheduling,
  trusted functions and executable compatibility evidence.
- `lib/spreadsheet/server/repository.ts`, `app/api/spreadsheet/route.ts`,
  File Manager/data/storage callers: persistence and authorization.

Trace editing through committed engine changes, debounced/max-wait autosave,
serialized in-flight revisions, server validation and immutable storage objects,
atomic revision comparison, conflict handling, cleanup and reopen. Verify live
source before quoting limits or engine versions. Files metadata and owner/RLS
checks apply to native sheets; engine functionality does not imply server support.

Explain theme changes without losing edits, definite editor height, focus/edit
keyboard behavior, saved/unsaved/error states, cloud save versus local native
`.studio-sheet.json` backup, and single versus multiple loaded workbooks.
Differentiate sheets within a workbook, loaded workbooks in a document, and
cross-document references. A passing formula fixture is not complete Excel parity.

Current documented gaps include integrated XLSX import/export, shared editing,
charts/pivots, stable cross-document references and revision history; confirm
before describing a gap as implemented. Custom formulas are trusted app code,
not arbitrary user JavaScript. Synthetic lab behavior does not prove production
hosting compatibility. Return the requested UI/engine/data trace, source links,
known limits and relevant tests. Do not open private documents or mutate sheets
merely to explain implementation. Side-sheet styling is a different workflow.
