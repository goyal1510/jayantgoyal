# Portfolio routes and data flows

This page catalogs every implemented Portfolio page and route handler. All
Portfolio pages are public and indexable according to their page metadata and
the Portfolio sitemap/robots rules.

## Page routes

| Route             | Responsibility                                                   | Primary runtime source                   |
| ----------------- | ---------------------------------------------------------------- | ---------------------------------------- |
| `/`               | Full editorial home                                              | `getEditorialPortfolioData()`            |
| `/about`          | Detailed profile, experience, skill, and credential narrative    | Editorial data                           |
| `/contact`        | Public enquiry interface                                         | Shell/contact CMS data                   |
| `/terms` | Shared public service terms; preserves existing Studio account terms | Authored policy content |
| `/privacy` | Shared privacy notice and privacy-request contact | Authored policy content |
| `/cookies` | Browser-storage inventory and cookie choices | Authored policy content |
| `/resume`         | Resume presentation and PDF entry                                | Shell data and `/api/resume`             |
| `/analytics`      | Aggregate traffic, geography, caching, and real-user performance | CMS `analytics` section plus Cloudflare  |
| `/work`           | Visible work catalog                                             | Editorial work records                   |
| `/work/[slug]`    | Published case study                                             | Work slug and publication guard          |
| `/blog`        | Published Blog index                                          | `portfolio.blog_posts`                |
| `/blog/[slug]` | Published article                                                | Blog slug query and Markdown renderer |

The app also owns `layout.tsx`, `error.tsx`, `not-found.tsx`, `manifest.ts`,
`robots.txt`, and `sitemap.ts` for global presentation and discoverability.

The root `src/proxy.ts` rewrites HTML page requests with `Accept: text/markdown`
to `/llms.txt`. Direct catalog, robots, API, and `auth.md` requests stay on
their own handlers. The editorial layout registers WebMCP navigation tools when
the browser exposes `navigator.modelContext`.

The root layout renders one shared footer after the page content on every
Portfolio page, including Contact and article/case-study detail pages. It uses
the cached shell profile for the copyright name, location, social links, and
hydrated email link. The footer stays at the bottom of short pages and follows
longer content in normal document flow; the Contact section owns only the
contact details and enquiry form.

The shared footer retains the original Contact footer's font size, icon sizes,
copyright, location, and circular social/email links. It uses a warm beige
surface with dark text and borders, a thin divider flush with the top edge,
and 8px above and below the content row. At 760px and below, the location is
hidden and the copyright and icons share one row. Contact owns the spacing
below its enquiry form; that spacing does not add empty space to the shared
footer on other pages.

## Route handlers

| Method and route                                             | Input and authorization                                    | Operation                                                                        | Failure/degradation                       |
| ------------------------------------------------------------ | ---------------------------------------------------------- | -------------------------------------------------------------------------------- | ----------------------------------------- |
| `POST /api/contact`                                          | Public JSON; hashed client IP rate limit                   | Validate enquiry, load CMS recipient, send with Resend                           | `400`, `429`, `500`, or fail-closed `503` |
| `GET /api/github-contributions`                              | Valid GitHub username and period                           | Fetch contribution calendar with server token and bounded cache                  | Non-sensitive unavailable payload         |
| `GET /api/github-loc`                                        | Valid GitHub username                                      | Fetch language/code statistics through `@jayantgoyal/github`                     | `404` or `503`, no provider details       |
| `GET /api/resume`                                            | Public request                                             | Export Google document as PDF                                                    | Checked-in PDF, CMS URL, then safe error  |
| `GET /llms.txt`                                              | Public request; `Accept: text/markdown` uses markdown type | Generate current Portfolio discovery text from shared identity and URL contracts | Markdown or plain-text response           |
| `GET /auth.md`                                               | Public request                                             | Explain that this origin is public and Auth owns human sign-in                   | Markdown response                         |
| `GET /.well-known/api-catalog`                               | Public request                                             | RFC 9727 linkset of public Portfolio handlers                                    | `application/linkset+json`                |
| `GET /.well-known/ai-catalog.json`                           | Public request                                             | ARD capability catalog for llms.txt, API catalog, and auth.md                    | JSON with CORS `*`                        |
| `GET /.well-known/oauth-protected-resource`                  | Public request                                             | RFC 9728 metadata; `authorization_servers` is this origin                        | JSON with CORS `*`                        |
| `GET /.well-known/oauth-authorization-server`                | Public request                                             | RFC 8414 metadata plus Auth.md `agent_auth` for anonymous public access          | JSON with CORS `*`                        |
| `GET /.well-known/openid-configuration`                      | Public request                                             | OIDC discovery fields for the same issuer                                        | JSON with CORS `*`                        |
| `GET /.well-known/mcp/server-card.json`                      | Public request                                             | MCP Server Card pointing at public `llms.txt` resources                          | JSON with CORS `*`                        |
| `GET /.well-known/agent-card.json`                           | Public request                                             | A2A Agent Card for public Portfolio discovery skills                             | JSON with CORS `*`                        |
| `GET /.well-known/agent-skills/index.json`                   | Public request                                             | Agent Skills discovery index                                                     | JSON with CORS `*`                        |
| `GET /.well-known/agent-skills/portfolio-discovery/SKILL.md` | Public request                                             | Portfolio discovery skill                                                        | Markdown response                         |
| `GET/POST /agent/identity`                                   | Public JSON                                                | Anonymous registration reply: no credential is issued                            | `public_resource` JSON                    |
| `GET/POST /agent/identity/claim`                             | Public JSON                                                | Claim ceremony is not enabled on this public origin                              | `404 claim_not_enabled`                   |
| `GET /robots.txt`                                            | Public request                                             | Indexing rules, Content Signals, and Agentmap                                    | Plain-text response                       |

## Editorial read flow

The home sections run in this order: Hero, Work, About, GitHub activity,
Blog, and Contact, with the engineering proof strip directly after Hero.
Work uses the original two-column desktop grid and manual horizontal scrolling
on mobile. Blog uses the original article list. Project screenshot galleries
change only when a visitor selects a screenshot; they have no timed playback.
Shared section and page headings span the available row, with supporting copy
below and long-form body text kept within the reading column. The Home About
preview shows the combined experience duration and links to the detailed
biography rather than repeating its role/location fact table.

The home engineering proof strip uses four columns on desktop. At 760px and
below, its metrics stack in one column with consistent horizontal dividers,
aligned text, and no vertical borders.

```text
Server page
  → cached editorial or shell loader
  → anonymous Supabase server client
  → parallel explicit-column queries in portfolio schema
  → contract readers for JSON/array fields
  → editorial view model
  → server-rendered Portfolio components
```

`getEditorialPortfolioData()` loads the complete home/About/Work contract.
`getPortfolioShellData()` loads the smaller profile/navigation/section subset
needed by shared layout and Resume behavior. Both use React request caching and
Next data caching with the `portfolio-content` tag and a 60-second revalidation
window. The complete loader also reads the Drizzle experience aggregate through
the restricted Portfolio backend login. Its column-limited aggregation includes
only flagged date intervals and exposes no individual hidden records. Displayed
career periods come from exact dates when available, otherwise the legacy
historical label. The About page uses a consistent date-and-story layout for
career and education entries.

## Blog read flow

```text
Blog page
  → Blog query helper
  → portfolio.blog_posts
  → published + visible filter
  → Portfolio Blog contract
  → safe Markdown/remark rendering
```

Blog resides with its Portfolio owner. Admin's Blog workspace is the
capability-authorized editor. Publishing or unpublishing invalidates public
Blog paths.

## Contact flow

1. Derive the originating IP from trusted deployment headers.
2. Hash it with `CONTACT_RATE_LIMIT_SECRET`; raw IP is not stored as the key.
3. Call `portfolio.consume_contact_rate_limit`.
4. Fail closed if configuration or the database limiter is unavailable.
5. Require name, email and message, trim whitespace, reject oversized fields
   without truncation (120/320/3,000 characters), and validate email shape.
6. Load the canonical recipient from Portfolio contact data.
7. Escape HTML and send text plus HTML through Resend.

The database rate limiter is an abuse boundary, not analytics. Delivery logs
must not include secrets or unnecessary enquiry contents.

## Resume flow

The Resume page lazily loads its canonical PDF from `/api/resume` through
React-PDF/PDF.js and extracts a fluid reading layout on every screen. It preserves
text, headings, bullets, and safe annotated links without
duplicating résumé content. It wraps to the available width at normal reading size,
places right-column dates and details on separate lines, and keeps labelled skill
categories as individual list items with emphasized labels.
Desktop and mobile use a compact Résumé title and a single download control,
omit the PDF's repeated name, and present contact links without pipe separators.
The page does not embed a PDF viewer or provide PDF zoom controls; the download
action delivers the PDF file. Document, page, or reader failure hides the entire reading section;
the download action remains in the page header. Development and production build
commands prepare versioned, first-party PDF.js worker, font, CMap, and WASM assets under `public/pdfjs/`;
these generated files are ignored by Git.

When all Google service-account variables exist, the Node.js route creates a
short-lived signed OAuth assertion, obtains a Drive read-only token, and
exports the configured document as PDF. The response is cached at the edge for
five minutes with stale revalidation.

If provider configuration or export fails, the route serves
`public/documents/Jayant_Goyal_Full_Stack_Software_Engineer.pdf`. If that file is unavailable,
it follows a different CMS-configured resume location. It returns a safe
unavailable error instead of redirecting back to itself.

## GitHub flow

Both GitHub handlers validate the public username before provider access. The
in-process response cache has a one-hour TTL and a 25-entry bound; public edge
cache headers allow stale revalidation. `GITHUB_TOKEN` stays server-only.

## Cloudflare analytics flow

The public `/analytics` page accepts only the fixed `24h`, `7d`, and `30d`
range options and is exposed through the shared desktop and mobile Portfolio
navigation. Portfolio queries Cloudflare from server-only modules and caches
each fixed range for 15 minutes. A zone-scoped Analytics Read token supplies
edge traffic, cache, bandwidth, and country request aggregates. A separate,
least-privilege Account Analytics Read token supplies Web Analytics real-user
measurements filtered to the canonical `jayantgoyal.com` host. The 24-hour view
uses complete hourly groups; longer views use daily groups to stay within
dataset limits.

Only aggregate visitors, requests, bytes, cached bytes, country totals, threat
request counts, Web Vital rating distributions, and P75 LCP, INP, CLS, FCP, and
TTFB measurements reach client chart components. The traffic dashboard separates
request bars and a visitor area into aligned, single-scale plots and compares
cached with uncached delivery in a stacked area. The map exposes aggregate hover
summaries and a single animated country inspector without a competing
ranked-country list;
country-level Web Vitals appear only after ten measured visits. The experience
explorer explains P75, applies the published good/poor thresholds, and lets the
visitor select one metric trend at a time.

Countries with fewer than five requests in the selected range are withheld.
Provider credentials, IP addresses, query strings, URLs, and request-level
records are never returned to the browser. Edge failure renders a safe page
fallback; missing or unavailable RUM configuration degrades only the experience
panel while keeping traffic analytics visible. Shared editorial loaders retain
their 60-second data cache, while the Resume's PDF renderer loads lazily so it
does not compete with above-the-fold content.

## Admin write propagation

```text
Admin editor
  → capability-authorized Admin API
  → Portfolio contract validation
  → portfolio table / portfolio.blog_posts / portfolio-assets
  → public path and tag revalidation
  → next Portfolio request reads canonical data
```

Any change to selected columns, JSON shapes, section keys, asset kinds, or
publication semantics must update `@jayantgoyal/portfolio-contracts`, the public
loader, Admin validation/editor behavior, tests, and database constraints in
one coherent change.

Legacy `/writing` and `/writing/[slug]` URLs permanently redirect to `/blog`
and `/blog/[slug]`. Published article slugs and IDs are preserved.
Blog and case-study Markdown render legacy links directly to `/blog` routes,
including absolute links on canonical Portfolio hosts. Query strings and
fragments survive normalization; external websites are not rewritten. Retired
article destinations use the same slug registry as the permanent redirects.
The stored CMS prose is preserved, so existing drafts also benefit when published.
