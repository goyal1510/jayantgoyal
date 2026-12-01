# Spreadsheets

Studio's account workspace at `/spreadsheet` lists private spreadsheet documents.
Users can create a blank spreadsheet, edit its title, save it to the cloud, and
reopen it. The editor uses a single title line with an adjacent Unsaved, Saving,
or Saved badge. Native Univer controls provide the formula bar, grid, formatting,
and worksheet tabs. A compact workbook switcher appears only when a document
contains multiple loaded workbooks; single-workbook documents show just their
user-given title. The editor
fills the available shell area without page padding or a footer. A client-side
shell follows navigation between the list and workbook routes, so sizing and
sidebar selection remain correct without a hard refresh. Native keyboard focus
is enabled: select a cell and type to replace its contents; F2 or double-click
edits the existing contents. Autosave captures committed cells without ending
an in-progress cell edit. Light/dark mode changes update the existing Univer
runtime through its theme API, without recreating the workbook or discarding edits.

## Cloud Persistence

Committed cell edits, formatting changes, and title edits autosave after 1.5 seconds
of inactivity, with a five-second maximum wait during continuous edits. Saves serialize revisions and include edits made during an in-flight
save. Temporary failures retry with bounded backoff and on reconnection; permission,
session, and revision-conflict failures require attention. The save badge stays
unsaved or shows a failure until the latest edit is acknowledged. Sidebar links
flush pending edits before leaving, and closing a tab warns about unsaved changes.
Save and Ctrl/Cmd+S also save immediately. Revision history is not implemented.
Local download remains
available as a native `.studio-sheet.json` backup, not an Excel export.

Workbook contents live as immutable JSON objects in the existing private
`studio-files` Supabase Storage bucket. Metadata, owner, folder, object pointer,
and modification revision live in `studio.file_entries`. New documents appear
under `/Spreadsheets/` in Files; opening a native spreadsheet there opens its
editor. Files can move, rename, trash, and restore these records through the
existing File Manager workflows. Moving a file does not change its document ID.
No additional database table, migration, secret, or hosted service is required.

The API authorizes a live Supabase user and uses verified identity, the restricted
Studio database login, ownership RLS, and existing Files capabilities. Reading
requires `studio.files.read`; creating requires read/create; updating also needs
update. Admin's user and role Files permissions and individual denials apply.
These documents are private; sharing is not implemented.

Each save uploads a new object, then atomically compares and advances the
metadata revision under the same owner lock used by File Manager. A conflicting
save returns 409 without replacing the current document. Failed commits clean
up the new object; successful saves attempt to remove the old object. Cleanup
failures are logged without misreporting a committed save as failed. Storage
cleanup requires the existing Files delete permission; denied cleanup can leave
unreferenced private objects. No privileged key bypasses those permissions.

Documents are limited to 2 MB, 20 loaded workbooks, and 100 worksheets per
workbook. Stored envelopes identify the format, application schema version,
engine version, and active workbook. The API validates the native structure;
it never executes workbook formulas or accepts user-provided JavaScript.

## Engine Boundary

Univer 1.6.2 supplies the editor and formula engine. Coordinated packages use
that exact version. The browser-only editor mounts with a definite height and
is disposed during React cleanup. Initial calculation waits for the engine's
steady lifecycle stage. SDK code is isolated behind
`src/lib/spreadsheet/engine/adapter.ts`; headless tests use the same adapter.

The development-only `/spreadsheet-lab` preview uses synthetic Sales and
Dashboard workbooks and returns 404 in production. Its Dashboard formula
`=SUM('[Sales.xlsx]January'!B2:B4)` calculates 6000; updating the last source
value from 3000 to 4000 recalculates it to 7000. Saving the preview still needs
a signed-in user with Files access. Never load private documents into this
unauthenticated preview.

## Formula Compatibility And Limits

`src/lib/spreadsheet/compatibility/formula-cases.ts` inventories all 89 requested
function names with executable result assertions. Dynamic arrays check spilled
ranges. Additional tests exercise exact/approximate/missing VLOOKUP,
INDEX/MATCH, error propagation, custom functions, source edits, cell clearing,
and multi-sheet snapshot reload. Passing these fixtures does not establish
complete Excel compatibility for every argument, locale, or imported document.

`JAYANT_CUSTOM` version 1 is a trusted application function accepting exactly two
finite numbers. Users cannot register JavaScript implementations. Formula
calculation stays in the browser; there is no server formula-evaluation endpoint.
The current core engine can retain cached values for circular references; a
user-facing circular-reference diagnostic is not implemented.

| Capability                        | Current Behavior                                                        |
| --------------------------------- | ----------------------------------------------------------------------- |
| Cloud save and reopen             | Private native document with autosave and stale-revision detection      |
| Multiple loaded workbooks         | Persisted together in one document and one calculation runtime          |
| Cross-document references         | Not integrated; no stable remote reference bindings or dependency graph |
| XLSX import/export                | Not integrated; official Exchange is a commercial server module         |
| Sharing and collaborative editing | Not integrated                                                          |
| Charts and pivot tables           | Not installed; commercial modules                                       |
| ODS, VBA, encrypted Office files  | Not supported by the selected conversion path                           |

## Future Integration Constraints

The official Exchange module and Collaboration SDK were evaluated separately
with synthetic documents; they are not application dependencies or production
services. Conversion needs per-feature fidelity checks, retained original
uploads, and clear warnings. Cross-document loading needs permission checks,
stable IDs, cycle handling, dependency tracking, and revision-aware invalidation.
Shared documents need separate storage authorization; do not broaden File
Manager's owner-only policies.

Univer's Node transport attaches to an HTTP server rather than directly to a
Next.js Route Handler. Vercel's WebSocket beta has bounded connections and
reconnects can reach another instance, requiring durable shared coordination.
A local SDK test does not establish production Vercel compatibility. Licensing
and deployment compatibility must be verified before enabling these features.

## Verification

```sh
pnpm exec vitest run apps/studio/web/src/lib/spreadsheet apps/studio/web/src/app/api/spreadsheet apps/studio/web/src/app/spreadsheet-lab/page.test.ts
pnpm test:db:spreadsheets:local
pnpm --filter @jayantgoyal/studio-web test:spreadsheet:browser
pnpm --filter @jayantgoyal/studio-web check-types
pnpm --filter @jayantgoyal/studio-web build
```

The database command uses disposable local PostgreSQL and synthetic users; it
never targets the linked remote project. Browser tests use a development server
and synthetic documents. Their artifacts go to the system temporary directory.

## Vendor References

- [Next.js integration](https://docs.univer.ai/guides/sheets/getting-started/integrations/nextjs)
- [Formula APIs](https://docs.univer.ai/guides/sheets/features/core/formula)
- [Conversion formats](https://docs.univer.ai/server/import-export/node)
- [Collaboration requirements](https://docs.univer.ai/server/requirements)
- [Licensing](https://univer.ai/pricing/)
- [Vercel WebSockets](https://vercel.com/kb/guide/do-vercel-serverless-functions-support-websocket-connections)
