---
name: work-history
description: Maintain separate office/company and personal monthly work records from GitHub, support evidence and user corrections, then prepare plain month-wise Markdown or PDF summaries for work reviews. Use for updating a work log or salary/appraisal summary, not ordinary repository implementation.
---

# Work History

Keep a reusable record of what the user actually worked on. Reuse the existing audit and collect new or changed evidence instead of re-auditing all history on every request.

## Final visible structure

Use the existing personal Notion workspace and keep Office and Personal as separate top-level pages:

```text
Workspace
  Office
    Company name
      Work
        Year
          Month
  Personal
    Work
      Year
        Month
```

The month is the main writing page, with product/application headings and work bullets. Date headings inside a month are optional; do not automatically create daily pages. Do not insert an extra Work History, Company or Employers container above or between these levels.

Do not create evidence, attribution, audit or metadata pages in Notion during setup, refresh, export, or onboarding another company. Keep source ledgers, corrections and coverage in private local backing files. A removed page must stay removed: do not recreate it under a new name, restore it from Trash, or use an archived page binding as an update target. Only change this if the user explicitly requests that specific page. Requests to update work history or prepare a salary review are not permission to create those pages.

## Find the existing record

Read `~/.codex/work-history/config.json` when present, or use an explicitly supplied record root. This machine-local configuration points to the private data folder, Notion workspace/root and active scope/company. Use `Office -> Company name -> Work -> Year -> Month` and `Personal -> Work -> Year -> Month` in Notion and local records. Do not store personal evidence, account bindings or machine-specific paths in this skill's source files.

Resolve office or personal scope first. Never mix the sources, corrections or records of those scopes. Read the company/personal profile, applicable attribution corrections, coverage manifest and requested month files first. The data layout and event fields are in [references/storage.md](references/storage.md). Create a new company under Office when the user changes companies; never rename or merge the previous employer's record into the new company. For a user-requested naming correction, rename the existing record in place and retain an alias plus its page bindings; do not create a duplicate company. Do not guess employment dates from audit coverage.

For normal updates, read the existing Notion month page before writing. Notion is the editable source of truth once connected; Markdown files are dated local/export snapshots. Preserve mobile edits. If Notion is unavailable, label local changes pending sync rather than claiming the cloud is current. If bindings are missing, find the existing Office/Personal roots and their Work pages before creating another.

## Update the record

- Resolve employer, date range, timezone, GitHub identities and source scope. Ask only when an unresolved employer/account/destination ambiguity affects the work.
- Keep direct implementation, coauthorship, idea origin, planning, review, PR ownership, operational execution and merge-only activity distinct. User corrections outrank inferred repository attribution. Read all applicable correction rules before processing evidence and again before generating a report. Scope exclusions by employer, period and type of credit; they must not suppress genuinely new work at a future employer.
- Use [references/evidence.md](references/evidence.md) when collecting or refreshing history. An export-only request needs no fresh full GitHub audit.
- Apply dates in the employer profile's timezone. Preserve occurrence, authored, merged, reported and deployed dates separately. A later session-note commit must not silently move the work to that later month.
- Merge new evidence by stable IDs (repository+SHA, repository+PR, review/comment URL, Slack permalink). Deduplicate development/squash/rebase/integration copies into logical delivery groups. Never turn merge operators, bot authors, PR ownership or a large coauthor trailer into sole implementation credit.
- Preserve open, merged, closed-unmerged, superseded, reverted, gated and deployment status. A merged plan or disabled foundation is not a live feature. Record unresolved attribution and missing coverage privately; omit unsupported claims from shareable summaries.
- Keep source links and evidence status with the employer's private evidence record. Do not copy credentials, patient data, raw clinical payloads or raw private conversations into notes, Notion, skill source or exports.
- Update only the relevant employer/months. Fetch Notion pages first, preserve child pages and human edits, and use targeted changes. Never replace a whole hierarchy or erase earlier notes to make regeneration easier. Follow the connected Notion tool's content syntax and private-page rules. No publishing, invitations, permission changes or outbound email/Slack are implied.
- Before creating pages, check the proposed titles and parents against the final visible structure. On a routine refresh, create only missing requested company/Work/year/month pages; do not add supporting metadata pages or repopulate removed ones.
- Advance a coverage checkpoint only after its scope completed successfully. Keep partial checks explicit. Revisit recently updated PRs so late merges/reviews on older work are included; a last-SHA checkpoint alone is insufficient.

## Write in the user's voice

Default to a short opening beginning **I worked on...**, then:

```markdown
## January 2027

### Product or application

- Worked on the specific feature or fix.
- Reviewed the relevant work or helped with the specific support issue.
```

Use chronological month -> product/application -> work done. Keep ideas/planning, support and team help under the relevant month. Do not add the reverse product -> month view unless requested. Avoid formal contribution-review titles, productivity scores, invented savings and repetitive audit commentary. Keep important shared attribution and delivery qualifications in plain language.

Use one `YYYY-MM.md` file per scope/company/Work/year/month. The month is the main writing page; dated headings are optional, and separate date pages are only needed when requested or justified by substantial notes. Use `scripts/monthly_records.py split` for initial splitting and `combine` to assemble selected months; existing different files are never silently overwritten. Use `--scope office --company <id>` or `--scope personal` (without a company). Read `--help` for arguments. This script manages Markdown only; it does not authenticate, collect evidence or sync Notion.

For a PDF request, use the available PDF skill and bundled runtime, render and inspect every page, and verify it matches the corrected Markdown. Name shareable exports by person and date range only when useful; do not alter historical records to fit the report.

## Finish

Read back created cloud records as needed to establish the hierarchy and content are correct. Save returned page IDs/URLs and per-month export hashes in the private manifest. Distinguish local preparation, cloud-saved pages and unsynced edits. Report the Notion root, files changed, checks performed and any real remaining gap. Do not schedule monthly jobs, commit/push the skill, or send the report unless requested.
