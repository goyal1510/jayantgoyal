# Studio capability catalog

This is the human-readable map of Studio's implemented capabilities. Runtime
availability and display details are defined by Studio registries and route
files.

## Product inventory

| Product card    | Access  | Status    | Owned implementation                                                          |
| --------------- | ------- | --------- | ----------------------------------------------------------------------------- |
| Tech Tools      | public  | available | 79 browser utility pages plus optional account usage history                  |
| Game Hub        | account | available | Nine local/computer games; eight online-room variants                         |
| Expense Tracker | account | available | Accounts, transfers, nested categories, budgets and settings                  |
| File Manager    | account | available | Private folders/files, upload, move, copy, rename, Trash previews and restore |
| Sync Scratchpad | account | beta      | Personal Kanban boards with notes, links, files and live updates              |

Portfolio/Blog links in Studio navigation are external destinations owned by
Portfolio, not Studio capabilities.

## Tool categories

All tool pages live below `/tools`, are public/indexable, and keep their
implementation in Studio. Signed-in users can favorite tools and record recent
usage through `/api/tools/usage`.

Tool favorites use a star-only button with an accessible add/remove label and
pressed state.

Each tool's reference section, including its usage warning and FAQs, follows
the active tool during navigation without requiring a page refresh.

### Calculators (5)

- `/tools/calculators/chronometer`
- `/tools/calculators/eta-calculator`
- `/tools/calculators/fuel-density-calculator`
- `/tools/calculators/math-evaluator`
- `/tools/calculators/percentage-calculator`

Fuel Density Calculator converts 15°C-calibrated glass-hydrometer readings
using the ASTM Table 53B (1980) calculation procedure, including glass expansion.
It runs locally, supports 0–55°C and reference densities of 653–1075 kg/m³,
and displays one decimal place. The first compact row keeps density, temperature,
and a boxed corrected result together on mobile. Below it, repeatable Original inputs
accept reference densities from 653 to 1075, each beside its own boxed signed
difference (corrected density minus that Original). The + control adds rows
without a fixed limit; remove controls appear when multiple rows exist. Reset
sits below the comparisons and clears readings back to one empty comparison. The one-decimal difference is red below −3
or above +3 and green within that range, including both limits. Each difference remains blank until its Original and both
sample readings are valid. Empty or invalid sample readings clear both outputs.
Mobile uses reduced page spacing and no surrounding card padding or density unit labels. The calculator has no copy action or explanatory
text; instrument requirements and calculation limits remain in its reference section.
The calculation rounds observed density to 0.5 kg/m³ and temperature to 0.05°C,
then follows the prescribed hydrometer, expansion-coefficient, VCF and iteration
rounding/truncation before returning density to 0.1 kg/m³. Fixed-curve iteration
restarts when the corrected density crosses a correlation boundary, including
the gasoline/kerosene transition region. The reference section describes input
rounding and checking against the pump’s approved book before official recording.
It does not assess fuel quality. The original procedure and its seven checkout
examples are linked in `src/lib/tools/fuel-density-table53b.ts` and covered by
the calculator tests.

### Code and developer tools (9)

- `/tools/code-dev-tools/chmod-calculator`
- `/tools/code-dev-tools/crontab-generator`
- `/tools/code-dev-tools/docker-converter`
- `/tools/code-dev-tools/git-cheatsheet`
- `/tools/code-dev-tools/http-status-codes`
- `/tools/code-dev-tools/json-diff`
- `/tools/code-dev-tools/keycode-info`
- `/tools/code-dev-tools/regex-cheatsheet`
- `/tools/code-dev-tools/regex-tester`

### Converters (15)

- `/tools/converters/base64-encoder-decoder`
- `/tools/converters/base64-file-converter`
- `/tools/converters/color-converter`
- `/tools/converters/date-time-converter`
- `/tools/converters/integer-base-converter`
- `/tools/converters/json-to-toml`
- `/tools/converters/json-to-xml`
- `/tools/converters/json-to-yaml`
- `/tools/converters/roman-numeral-converter`
- `/tools/converters/temperature-converter`
- `/tools/converters/toml-to-json`
- `/tools/converters/toml-to-yaml`
- `/tools/converters/xml-to-json`
- `/tools/converters/yaml-to-json`
- `/tools/converters/yaml-to-toml`

### Formatters (5)

- `/tools/formatters/json-minify`
- `/tools/formatters/json-prettify`
- `/tools/formatters/sql-prettify`
- `/tools/formatters/xml-formatter`
- `/tools/formatters/yaml-prettify`

### Generators (7)

- `/tools/generators/ipv6-ula-generator`
- `/tools/generators/mac-generator`
- `/tools/generators/random-port-generator`
- `/tools/generators/rsa-key-generator`
- `/tools/generators/token-generator`
- `/tools/generators/ulid-generator`
- `/tools/generators/uuid-generator`

### Hash and encryption (4)

- `/tools/hash-encryption/encrypt-decrypt`
- `/tools/hash-encryption/hash-text`
- `/tools/hash-encryption/hmac-generator`
- `/tools/hash-encryption/password-strength`

Cryptographic utilities are browser tools, not a promise that generated or
entered secrets are suitable for production key management.

### Media and QR (4)

- `/tools/media-qr/camera-recorder`
- `/tools/media-qr/qr-code-generator`
- `/tools/media-qr/svg-placeholder-generator`
- `/tools/media-qr/wifi-qr-code-generator`

### Network tools (3)

- `/tools/network-tools/ipv4-address-converter`
- `/tools/network-tools/ipv4-range-expander`
- `/tools/network-tools/ipv4-subnet-calculator`

### Other utilities (10)

- `/tools/other/basic-auth-generator`
- `/tools/other/device-information`
- `/tools/other/emoji-picker`
- `/tools/other/html-entities`
- `/tools/other/json-to-csv`
- `/tools/other/markdown-to-html`
- `/tools/other/mime-types`
- `/tools/other/open-graph-generator`
- `/tools/other/outlook-safelink-decoder`
- `/tools/other/url-encoder-decoder`

### Parsers and validators (6)

- `/tools/parsers-validators/email-normalizer`
- `/tools/parsers-validators/iban-validator`
- `/tools/parsers-validators/jwt-parser`
- `/tools/parsers-validators/phone-parser`
- `/tools/parsers-validators/url-parser`
- `/tools/parsers-validators/user-agent-parser`

### Text tools (11)

- `/tools/text-tools/case-converter`
- `/tools/text-tools/list-converter`
- `/tools/text-tools/lorem-ipsum-generator`
- `/tools/text-tools/numeronym-generator`
- `/tools/text-tools/slugify-string`
- `/tools/text-tools/string-obfuscator`
- `/tools/text-tools/text-diff`
- `/tools/text-tools/text-statistics`
- `/tools/text-tools/text-to-ascii-binary`
- `/tools/text-tools/text-to-nato`
- `/tools/text-tools/text-to-unicode`

## Game catalog

| Game                | Local/computer modes | Online room | Server action          |
| ------------------- | -------------------- | ----------- | ---------------------- |
| Rock Paper Scissors | computer             | yes         | Move submission        |
| Tic Tac Toe         | local and computer   | yes         | Move submission        |
| Dare X              | local multiplayer    | yes         | Turn/action submission |
| Connect Four        | local and computer   | yes         | Generic session move   |
| Memory Match        | local and computer   | yes         | Card flip action       |
| Wordle              | solo                 | yes         | Seeded guess action    |
| Typing Speed        | solo                 | no          | Result history         |
| Chess               | local                | yes         | Legal move submission  |
| Ludo                | online-first         | yes         | Dice/token action      |

The common online data model stores a session, participants, ordered moves,
results, state, turn owner, status, and completion. Game-specific route handlers
validate payload and rules, then use the product-owned Drizzle transaction to
record the transition atomically.

## Account workspace flows

### Expense Tracker

`/expenses` redirects to Dashboard, which owns record creation and editing in a
side sheet. Accounts, Categories,
Budget Planning and Settings have separate sidebar destinations and route pages.
The record sheet shows Income/Expense/Transfer and amount first, followed by
category/subcategory selection, account, date and an optional note. The amount
calculator keypad opens on request. Category selection supports any
depth and can stop at a parent category. The calculator evaluates decimal
arithmetic exactly and rounds only the final currency amount. Negative results
become positive with an explicit warning; the record type determines money
direction. Zero amounts, division by zero and invalid expressions cannot save. Accounts have an exact opening balance and a balance derived from all
records. Transfers are one atomic record moving money between two different
owned accounts; they never count toward income, expenses or budgets.

Income and expense categories form separate trees with cycle/ownership checks.
Monthly spending limits and income targets may cover an entire month, a group
or any subgroup. Parent actuals include their descendants; overlapping budgets
are displayed independently rather than added together. Archived accounts and
categories retain their existing records and cannot accept new ones.

Amounts use integer minor units and exact decimal parsing. Currency lives in
Settings and cannot be changed once accounts exist, preventing silent
relabeling of balances. Settings hold the default account, date format and decimal display. The entry
page always remains the home destination. JSON backup uses one consistent database snapshot of all owned records;
record-page export explicitly contains only the displayed page. Neither export
is an import or an automated external backup. Icons use the existing Lucide
pack with named, searchable choices and restrained color badges.

### File Manager

Metadata and directory hierarchy live in `studio.file_entries`; bytes live in
`studio-files`. APIs create folders, request signed upload URLs,
complete uploads, list directories, rename, trash, restore, copy, and move. A
missing root is initialized only after an actual not-found response; permission
and setup errors remain visible. Directory trash/restore is atomic for its
children; path conflicts abort restoration. Account-scoped list/grid and sort
preferences are stored in the database. File
conflicts are explicit UI flows. Storage cleanup accompanies failed/overwritten
metadata operations where possible.

### Sync Scratchpad

Personal boards have custom ordered status columns and board-owned tags. Every
card has one status and can carry up to 20 tags, a title, optional note/code
content, up to 20 HTTP(S) links and up to 20 owned File Manager documents.
Content, tags, links and attachments save atomically. The default board and a
board’s last status are protected from deletion. Removing a tag removes its
card labels and keeps the cards.

Cards stay in their status columns. The full-width board keeps those columns
in a horizontally scrollable lane. Drag with a mouse or touch handle, or use
Space, arrows and Space on a keyboard; Escape cancels. Card status selects and
the editor provide alternatives. Add-card actions preselect the status.
Archives, title search and 100-card pagination bound larger boards.

A card can have an optional due date and an optional time after choosing a
date. Timed deadlines retain their named time zone; date-only deadlines keep
the selected calendar date. `/scratchpad/settings` manages boards, statuses,
tags and the account’s default time zone for new deadlines. Board/list view
and the selected board are also account-scoped. Settings reads omit card
content and File Manager document lists.

User-scoped Realtime notifications trigger canonical reloads; stale edits
return a conflict instead of overblog another device’s content. Attached
files continue to belong to File Manager; deleting a card keeps its files.

The card editor accepts direct uploads through the existing private signed
upload/complete flow (25 MB per file, up to 20 attachments). New files appear in
File Manager under `/Scratchpad/` immediately; saving the card attaches their
identifiers. Name conflicts get a new filename rather than replacing another
document. Cancelling the editor or removing an attachment keeps uploaded files
in File Manager. Partial upload failures retain successful selections and show
which files failed.

### Tool usage

`tool_favorites` stores one user/tool pair. `tool_history` stores bounded recent
use and update timestamps. Anonymous users can use tools without database
history.

## Browser-local and provider-backed capabilities

Tools process input in the browser. QR code generation uses a local encoder,
including Wi-Fi credentials. Structured JSON/YAML/TOML converters share a
bounded parsing engine; duplicate YAML keys, unsafe integers and unsupported
TOML null values are rejected instead of silently losing data. SQL formatting
uses PostgreSQL syntax. XML conversion uses explicit `@_` attribute and `#text`
mappings; ordered XML serialization preserves mixed-content text rather than
inserting whitespace. Tool workbenches separate errors from output, support
clear/copy actions and never upload or persist input. Clipboard success is
reported only after a completed write. Regex execution runs in an isolated
worker that is terminated after one second and collects at most 500 matches.

JWT Parser strictly decodes UTF-8 compact tokens with JSON object headers and
payloads. Decoding does not verify signatures or claims. Encrypted tokens are
unsupported; token contents remain in page memory.

Signed-in favorites are loaded from the database and remain in memory, with
pending writes guarded against rapid toggles and stale account responses.
Anonymous favorites use a separate device-local cache. Failed loads show a
retry action; failed writes preserve the previous favorite state. Recent
history is not loaded or recorded by the current tool UI.
