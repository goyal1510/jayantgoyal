# Private storage and employer boundaries

The skill's versioned source belongs in `.agents/skills/work-history/`. Work history is private user data outside the application's documentation tree. Keep it in the configured private record root and the user's chosen Notion hierarchy, even when the skill repository itself is private.

```text
<record-root>/
  INDEX.md
  Office/
    <company-id>/
      profile.json
      Work/
        INDEX.md
        corrections.json
        coverage.json
        2026/
          2026-10.md
        evidence/
          <audit-date>/
            manifest.json
            <sanitized source ledgers>
        exports/
          <requested-period>.md
          <requested-period>.pdf
  Personal/
    profile.json
    Work/
      INDEX.md
      coverage.json
      2026/
        2026-10.md
```

In Notion, Office and Personal are separate private top-level pages in the user's workspace. Use Office -> Company name -> Work -> Year -> Month, and Personal -> Work -> Year -> Month. Do not add a Work History, Company or Employers wrapper page. Keep corrections, evidence and coverage metadata in private local backing files; they are not Notion navigation pages. Only create one of those supporting pages if the user explicitly requests that specific page. A new company gets a sibling under Office and its own source scope. Never move the prior job into a new company's record. A cross-company report must label company boundaries.

The month is the main editable page. Use date headings inside it when helpful. Do not automatically create a daily page for every date. A personal record has no employer and must not inherit office repositories, accounts or attribution rules. An initially empty personal month is a place to add notes, not evidence of work performed.

`profile.json`: schema_version, employer_id, display_name, timezone, author_name, known_identities, repository_scope, employment_dates (only if confirmed), notion page bindings.

`corrections.json`: rules with stable ID, user-confirmed wording, topic/claim scope, applicable employer/date bounds, excluded credit types or corrected recipients, confirmation date and status. An exclusion on historical implementation must not become a blanket lifetime ban on the topic. Keep corrections available independently of an old chat or an older evidence archive.

`coverage.json`: per-source scopes and successful checked-through timestamps, partial failures, baseline audit coverage, snapshot dates, Notion year/month IDs/URLs and exported content hashes. Distinguish audit-range start from hire date, and an intra-day snapshot from full-day coverage. Do not advance failed sources.

A normalized evidence entry should carry stable source_id, employer_id, products, summary, contribution_role, occurrence/authored/merged/reported/deployed timestamps when known, status, logical_delivery_group, source URLs, evidence strength and correction IDs. Existing heterogeneous CSV ledgers can remain intact if their schema/meaning is indexed; do not spend a routine update rewriting an entire audit into a new format.

Notion is the editable record after initial cloud creation; local Markdown and JSON bindings are backups and synchronization metadata. Before any refresh, read the current page. Reconcile mobile/manual additions with proposed source-based changes; do not overwrite them from stale exports. A hash mismatch means review the changed text, not discard it. Store IDs as returned, never fabricated from titles.

Keep any evidence index local with the private backing records. Do not create a cloud evidence index or attach backing ledgers to Notion as part of a normal setup or refresh. Label historical candidate-ledger entries as unconfirmed where the user later corrected attribution. Candidate evidence is not an approved work claim. If the user separately requests an evidence upload, use only sanitized material and the exact authorized destination.

For a user-requested company naming correction, rename the existing company page/folder in place, preserve its child-page bindings, source URLs and evidence IDs, and retain the former company label/ID as an alias. This differs from starting a new job, which needs a separate company record.

Within each Work page, Notion navigation shows only years and their months. Read correction rules from the private local record; removing visible metadata pages does not revoke those corrections. Never recreate, rename or restore removed evidence/attribution pages during setup, refresh or export. Preserve archived page IDs only as inactive historical bindings, not update targets. Reopening one requires an explicit user request for that specific page.
