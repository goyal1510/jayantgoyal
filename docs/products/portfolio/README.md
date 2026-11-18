# Portfolio

Portfolio is Jayant's public professional and editorial product at
[jayantgoyal.com](https://jayantgoyal.com). The implemented client is
`apps/portfolio/web`, workspace `@jayantgoyal/portfolio-web`, running locally on
port 3000.

## Product boundary

Portfolio presents Jayant as a Full-Stack Software Engineer. Its professional
role and hero headline are canonical CMS content; shared metadata defaults use
the same title.

Professional content distinguishes the company from its products. Neuraoak
Technologies Private Limited and US-registered CodeSync Health, Inc. are the
same business. Jayant works on CodeSync RCM and CodeSync Capture. Use those
full product names rather than treating CodeSync as a product or calling
CodeSync Capture "Charge Capture". The combined professional case study keeps
the existing `/work/codesync` URL for incoming links.

Portfolio owns the professional narrative presented to public visitors:

- home and section-based editorial presentation;
- About, education, experience, skills, credentials, and contact information;
- Work catalog and publishable case studies;
- Blog index and article rendering;
- Resume presentation and PDF delivery;
- contact enquiry validation, rate limiting, and email delivery;
- public GitHub contribution and code-statistic presentation;
- public, aggregate Cloudflare traffic, interactive geography, cache, security-signal, and real-user performance analytics;
- public SEO, structured data, sitemap, robots, agent discovery catalogs, and web manifest behavior.

Portfolio does not own account entry, private Studio workspaces, or account
access administration. Admin edits Portfolio data but does not become the
owner of the Portfolio contract.

## Current web surface

The client has nine public pages plus public API and agent-discovery route
handlers. The complete route behavior and request flows are in [routes and data
flows](routes-and-data-flows.md).

| Area           | Routes                                         | Source of content                                    |
| -------------- | ---------------------------------------------- | ---------------------------------------------------- |
| Editorial home | `/`                                            | Full Portfolio editorial loader                      |
| About          | `/about`                                       | CMS profile, experience, skills, credentials         |
| Work           | `/work`, `/work/[slug]`                        | Visible work and published case studies              |
| Blog           | `/blog`, `/blog/[slug]`                        | Published `portfolio.blog_posts`                     |
| Resume         | `/resume`, `/api/resume`                       | CMS shell plus Google/static PDF delivery            |
| Contact        | `/contact`, `/api/contact`                     | CMS contact data plus Resend delivery                |
| Analytics      | `/analytics`                                   | Aggregate Cloudflare edge and Web Analytics          |
| GitHub         | `/api/github-contributions`, `/api/github-loc` | GitHub provider APIs with caching                    |
| Discovery      | `/llms.txt`, `/auth.md`, `/.well-known/*`      | Agent catalogs, markdown negotiation, robots signals |

## Internal architecture

Server components load canonical data through
`src/lib/portfolio/editorial-server.ts` and Blog query helpers. The loader
selects explicit public columns, maps database records into editorial view
models, and is cached with the `portfolio-content` tag. Core `hero`, `about`,
and `contact` records are required; Home and Analytics menu copy live on their
own `section_content` keys, not on Hero or Activity. Query failures and missing core records
surface as errors rather than using duplicated static content.

Public person identity is deliberately not CMS content. The shared identity
registry supplies `Jayant Goyal` to the public view model, and the SEO title is
derived from that identity plus the CMS-owned role. Admin can still edit the
role, headline, current title, availability, Resume URL, GitHub username, and
SEO description. It cannot edit the public name or a duplicate SEO title.
`portfolio.hero` does not store a public name; identity stays in the shared
brand registry.

Section presentation copy lives on `portfolio.section_content`. Extra chrome
that is not a headline, accent, or supporting paragraph is stored in the
`labels` JSON object with named keys, not encoded into pipe-separated fields.

Portfolio owns an editorial component and CSS system under
`src/components/editorial` and `src/app/editorial`. This is intentionally not
the same application shell used by Studio, Admin, and Auth. Shared identity,
URLs, metadata helpers, and genuinely shared providers remain packages.
Home introduces the work, previews three CMS-owned working principles in About,
and links to the detailed background and timeline. Section headings occupy a full
row, and Blog detail pages use compact header spacing. Portfolio-owned spacing
tokens keep section padding at 40–64px on larger screens and 32–40px on mobile,
with 24–32px heading-to-content gaps and 32–48px page-introduction padding.
The Home hero sizes to its content with explicit fixed-navigation clearance
rather than a viewport-height minimum; detail pages use the same section scale
for covers, reading areas, and closing links.
The editorial shell supplies Home navigation, a persisted light/dark color
theme control, manually selectable project screenshots, a responsive résumé reading view, and a scroll-to-top
pill across every public page. The GitHub activity calendar follows the active
theme with distinct contribution palettes. Its period selector uses a
Portfolio-owned Radix control with keyboard navigation and theme-aware menus;
the rolling period is labelled “Last 12 months”. Contact uses a compact,
single-column form with name, email and message, followed by direct contact
links. Text fields share editorial input/textarea primitives with visible
keyboard focus. The same three-field contract drives server validation and
HTML/plain-text email delivery. Analytics owns light and dark chart, map,
inspector, tooltip, rating, and dashboard palettes.
The responsive navigation uses dedicated light and dark menu palettes so its
hamburger, overlay, dividers, metadata, and links follow the active theme and
remain legible in both modes.
CMS-backed public pages use incremental static regeneration with a one-minute
freshness window, including pre-rendered Work and Blog detail routes. Pages
whose output depends on request-time query parameters, including Contact and
Analytics, remain dynamic while their provider reads stay independently cached.
Initial-viewport headings render without scroll-linked reveal animation so text
paint is not delayed; below-the-fold editorial sections retain reveal motion.

## Contracts and dependencies

`@jayantgoyal/portfolio-contracts` lives at `apps/portfolio/contracts` because the
public Portfolio reader and Admin editor both consume the same table columns,
guards, section keys, Blog shape, asset rules, and presentation contract.
It remains a Portfolio-owned contract.

Portfolio also consumes:

- `@jayantgoyal/web-brand` for public identity and deployable web assets;
- `@jayantgoyal/web-urls` for canonical application origins;
- `@jayantgoyal/web-seo` for metadata and indexability helpers;
- `@jayantgoyal/github` for shared server-side GitHub statistics;
- Cloudflare's GraphQL Analytics API for aggregate edge traffic and host-filtered Web Analytics RUM;
- shared Tailwind, ESLint, and TypeScript configuration.

It uses the server-only database boundary from `@jayantgoyal/web-auth`, but
does not consume the shared application shell or a Supabase service-role client.

## Data ownership

Portfolio reads `portfolio.*` CMS tables, including `portfolio.blog_posts`,
using its restricted PostgreSQL login assuming `anon` under RLS. Admin performs capability-authorized
writes to the same contract and public `portfolio-assets` bucket.
`portfolio.contact_rate_limits` is an operational table used through a
server-only Drizzle transaction with restricted backend grants.

Career entries store exact start/end dates and an independent
`count_in_experience` flag. The Drizzle experience aggregate exposes only completed
months across included intervals, including entries hidden from the timeline.
It merges overlaps, excludes gaps and future work, includes an ended role's
last day, and accrues ongoing roles through the current UTC date. Accumulated
days are expressed as completed calendar months from the first included start.
The public reader formats the result as years/months under its existing
one-minute cache; no scheduled counter or redeployment is needed. Undated
historical entries retain their display period and cannot be counted until an
exact start date is supplied. Profile facts do not store a duplicate total.

The detailed table inventory and policies are in the [schema
catalog](../../shared-systems/data/schema-catalog.md).

The root layout, page/article metadata, manifest, favicon paths, and social
preview descriptors come from shared web contracts. Mutable editorial SEO copy
continues to come from Portfolio data where the content is genuinely specific
to the current public narrative.

## Environment and providers

`apps/portfolio/web/.env.example` is the client contract. It covers canonical
site origins, Supabase anonymous access, contact rate-limit hashing, GitHub,
Cloudflare analytics, Resend, and optional Google Resume export. Exact exposure, requirement, and
failure behavior is listed in the [environment variable
reference](../../reference/environment-variables.md).

Portfolio must never receive or use `SUPABASE_SERVICE_ROLE_KEY`. Contact and
provider credentials remain in server-only modules.

## Failure behavior

- Canonical CMS query or required-record failure renders an application error.
- Contact rate-limit configuration or database enforcement failure returns
  unavailable; it does not fail open.
- Invalid contact input returns a safe validation error; Resend failure does not
  expose provider details.
- Resume export falls back to the checked-in PDF, then a different CMS-configured
  resume URL, before returning unavailable.
- GitHub endpoints bound cache size and return unavailable responses when the
  provider fails.
- Valid empty Cloudflare arrays render a zero-traffic state, while missing or malformed data remains unavailable.
- Cloudflare traffic uses a zone-scoped read token, exposes only aggregate
  metrics, and degrades without returning provider details.

## Change checklist

For a public route or editorial change, update metadata, canonical/Open Graph
data, sitemap coverage, structured data, robots/indexability behavior, and the
route catalog. For CMS changes, update the Portfolio contract, Admin editor,
migration/schema snapshots, validation, loader mapping, and both products'
documentation together.

## Search identity and publication dates

The homepage heading uses the CMS hero headline; the canonical person name stays
in the logo, metadata and structured data. About identifies the person explicitly
and supplies ProfilePage markup.
Home, About and article authors share the stable `/#person` identity; article
author links point to `/about`. JSON-LD escapes CMS text for safe HTML embedding.
Blog posts and case studies display linked author bylines. Published case studies
also provide Article markup using that same person identity, and article closing
links connect technical writing to the work archive.

Sitemap and article metadata normalize known publication/update timestamps to
ISO 8601. Sitemap entries without reliable content modification dates omit
`lastmod`; deployments and request times must not fabricate content freshness.

Direct product links and account menus provide cross-product navigation; see the
[shared navigation contract](../../shared-systems/design-and-brand/README.md).

Public `/terms`, `/privacy` and `/cookies` pages provide the canonical policy
links used by all clients. The editorial footer reuses shared privacy controls
without importing the application shell or its surface stylesheet. Google
Analytics and Portfolio conversion events require current browser opt-in.

Policy pages read published IAM release content from the database using the
restricted public Portfolio connection. They use Blog's editorial reading layout
and display only the current effective policy. Drafts
are managed in Admin and never rendered publicly; there is no static fallback.
