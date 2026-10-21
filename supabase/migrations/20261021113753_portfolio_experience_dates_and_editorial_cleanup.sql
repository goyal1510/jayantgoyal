ALTER TABLE portfolio.experience
  ADD COLUMN start_date date,
  ADD COLUMN end_date date,
  ADD COLUMN count_in_experience boolean NOT NULL DEFAULT false;

-- Only the confirmed employment start is backfilled. Earlier month-only history
-- retains its period label and remains excluded until exact dates are supplied.
UPDATE portfolio.experience
SET start_date = DATE '2025-03-03', count_in_experience = true
WHERE id = 'c25f3b5d-3011-4e07-9881-af6e8b927e86';

ALTER TABLE portfolio.experience
  ALTER COLUMN period SET DEFAULT '',
  DROP CONSTRAINT experience_required_fields_nonblank_check,
  ADD CONSTRAINT experience_required_fields_nonblank_check CHECK (
    btrim(company) <> '' AND btrim(role) <> '' AND
    (start_date IS NOT NULL OR btrim(period) <> '')
  ),
  ADD CONSTRAINT experience_dates_check CHECK (
    (start_date IS NULL OR isfinite(start_date)) AND
    (end_date IS NULL OR (start_date IS NOT NULL AND isfinite(end_date) AND end_date >= start_date))
  ),
  ADD CONSTRAINT experience_count_requires_start_check CHECK (
    NOT count_in_experience OR start_date IS NOT NULL
  );

COMMENT ON COLUMN portfolio.experience.start_date IS
  'Exact first working date. Null only for historical entries with unconfirmed dates.';
COMMENT ON COLUMN portfolio.experience.end_date IS
  'Inclusive last working date; null means ongoing when start_date is known.';
COMMENT ON COLUMN portfolio.experience.count_in_experience IS
  'Whether this interval contributes to the public total; independent of timeline visibility.';
COMMENT ON COLUMN portfolio.experience.period IS
  'Legacy display label used only when exact dates have not been confirmed.';

-- This deliberately owner-evaluated public aggregate includes hidden counted
-- roles without exposing their records. No caller-controlled input or row data
-- is exposed; direct table reads keep their existing visibility RLS policies.
CREATE VIEW portfolio.experience_total WITH (security_barrier = true) AS
WITH included AS (
  SELECT daterange(
    start_date,
    least(coalesce(end_date + 1, (now() AT TIME ZONE 'UTC')::date), (now() AT TIME ZONE 'UTC')::date),
    '[)'
  ) AS working_days
  FROM portfolio.experience
  WHERE count_in_experience
    AND start_date < (now() AT TIME ZONE 'UTC')::date
), merged AS (
  SELECT unnest(range_agg(working_days)) AS working_days FROM included
), elapsed AS (
  SELECT min(lower(working_days)) AS first_day,
    coalesce(sum(upper(working_days) - lower(working_days)), 0)::integer AS days
  FROM merged
)
SELECT coalesce(
  extract(year FROM age(first_day + days, first_day))::integer * 12 +
  extract(month FROM age(first_day + days, first_day))::integer,
  0
) AS total_months
FROM elapsed;

ALTER VIEW portfolio.experience_total OWNER TO postgres;

COMMENT ON VIEW portfolio.experience_total IS
  'Intentional public aggregate across count_in_experience intervals, including hidden roles. Gaps excluded, overlaps merged, ended roles include their final day, ongoing roles accrue through UTC today. Accumulated days are converted to completed calendar months from the first included date. Exposes only total_months, never private career records.';
REVOKE ALL ON portfolio.experience_total FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON portfolio.experience_total TO anon, authenticated, service_role;


-- Editorial copy: each surface adds context rather than repeating the role inventory.

UPDATE portfolio.hero SET
  blurb = 'I build web applications that make complex operational work easier—from interfaces and reporting to integrations and automation.',
  seo_description = 'Explore Jayant’s professional engineering work, independent products and notes on building dependable software with React, Next.js and TypeScript.'
WHERE id = 'c53a7027-2c78-4877-a8c9-4b15c122b2c0';

UPDATE portfolio.about SET
  objective = 'Working directly with people taught me to look beyond the requested feature. I bring that habit to software: understand the workflow, connect the systems, and make the result dependable.',
  summary = 'How I approach the work.',
  story = ARRAY['Before my first engineering role, I worked with a nonprofit team on field campaigns and spoke with families directly. That experience taught me to ask what happens beyond the immediate request.', 'Personal projects gave me a place to connect interfaces, databases, authentication and deployment. An eight-month Internshala Full Stack Development program strengthened that foundation.', 'Today, I apply that perspective at Neuraoak. The timeline below covers each role and its results; the case studies explain the engineering decisions behind the work.']::text[],
  personal = '[{"label": "Location", "value": "Hyderabad, India"}, {"label": "Current role", "value": "Associate Product Engineer"}, {"label": "Degree", "value": "B.Tech, Computer Science & Engineering"}]'::jsonb
WHERE id = '302c0367-c9cc-4bf0-b4b3-c89bb32793bb';

UPDATE portfolio.section_content SET
  eyebrow = 'Portfolio'
WHERE section_key = 'hero';

UPDATE portfolio.section_content SET
  description = 'From field work and full-stack training to product engineering: the background, skills and decisions behind my work.'
WHERE section_key = 'about';

UPDATE portfolio.section_content SET
  headline = 'Selected work.',
  description = 'Production engineering and independent products, with the problems, contributions and results behind each one.'
WHERE section_key = 'work';

UPDATE portfolio.section_content SET
  headline = 'Notes on building software.'
WHERE section_key = 'writing';

UPDATE portfolio.section_content SET
  headline = 'Engineering toolkit.'
WHERE section_key = 'skills';

UPDATE portfolio.section_content SET
  headline = 'Experience.',
  description = 'Employment, independent projects and training, with the scope of each entry kept clear.'
WHERE section_key = 'experience';

UPDATE portfolio.section_content SET
  headline = 'Education.'
WHERE section_key = 'education';

UPDATE portfolio.section_content SET
  headline = 'Credentials.'
WHERE section_key = 'credentials';

UPDATE portfolio.section_content SET
  headline = 'Experience, in one document.',
  description = 'A PDF summary of my engineering work, education and skills.',
  supporting_text = 'If your browser cannot display the preview, use Download PDF above.'
WHERE section_key = 'resume';

UPDATE portfolio.section_content SET
  headline = 'Have a role to discuss?',
  description = 'Open to full-time roles, relocation and remote work.'
WHERE section_key = 'contact';

UPDATE portfolio.section_content SET
  headline = 'Continue the conversation.',
  description = 'Questions about a decision or a workflow? Let’s talk.'
WHERE section_key = 'article';

UPDATE portfolio.work SET
  github_link = NULL
WHERE slug = 'portfolio' AND github_link LIKE 'https://github.com/goyal1510/jayantgoyal%';

UPDATE portfolio.work SET
  github_link = NULL
WHERE slug = 'studio' AND github_link LIKE 'https://github.com/goyal1510/jayantgoyal%';

UPDATE portfolio.work SET
  github_link = NULL
WHERE slug = 'admin' AND github_link LIKE 'https://github.com/goyal1510/jayantgoyal%';

UPDATE portfolio.work SET
  github_link = NULL
WHERE slug = 'auth' AND github_link LIKE 'https://github.com/goyal1510/jayantgoyal%';

UPDATE portfolio.work SET
  short_description = 'Insurance AR queues, claim-check integrations and charge-posting automation for operational teams at Neuraoak.'
WHERE slug = 'codesync';

UPDATE portfolio.work SET case_study = case_study || '{"solution": "I owned Insurance AR workflows and queues and built charge-posting automation. The work addressed two concrete bottlenecks: slow access to claim information and repetitive checks before a claim could move forward. The architecture and decisions below describe the changes; the outcome separates measured improvements from platform-level results."}'::jsonb
WHERE slug = 'codesync' AND case_study IS NOT NULL;

UPDATE portfolio.work SET case_study = case_study || '{"solution": "The public reader loads typed, published CMS records through Server Components and a one-minute cache. Hidden work and unpublished case studies do not render detail pages. There is no parallel static catalog.\n\nThe public identity comes from the shared registry, while editable positioning and project content remain in the CMS. Contact, résumé delivery, GitHub and aggregate analytics use server-only provider boundaries.\n\nThe editing and publishing path is covered separately in [the CMS article](/writing/portfolio-cms-with-one-source-of-truth); this case focuses on what the visitor receives.", "outcome": "Public pages read the same canonical content that Admin edits. Published case studies provide a route from a short project summary to its engineering evidence, and the public reader stays independent of the private editing application."}'::jsonb
WHERE slug = 'portfolio' AND case_study IS NOT NULL;

UPDATE portfolio.work SET case_study = case_study || '{"solution": "The editor supports separate content preparation and publication controls for Work and Writing. Forms validate the shared Portfolio contract, then authorized mutations refresh the public reading paths. Editing does not require access to the public application’s source.", "architecture": "Admin routes authorize the live caller capability before creating a privileged server client. Validated writes target the portfolio schema; Portfolio reads published public columns through its own loader. The applications share the content contract, not their screens or server credentials.", "outcome": "Content can be edited and published through a private interface while the public site continues to read its canonical CMS records. The screenshots show the editing surface; the full write-to-read sequence is explained in the CMS article."}'::jsonb
WHERE slug = 'admin' AND case_study IS NOT NULL;

UPDATE portfolio.work SET case_study = case_study || '{"solution": "Studio brings public utilities and account-owned workspaces into one catalog. A visitor can use a browser formatter without creating a workspace; private files and persisted workspace records follow authenticated paths.\n\nFile Manager uses private storage and signed access. Expense Tracker keeps financial records within the owning workspace. Auth owns interactive sign-in, while Studio enforces session, membership and resource authorization.\n\nRuntime registries define the catalog, navigation and access classification. This keeps a growing collection of tools from becoming unrelated pages with inconsistent entry points."}'::jsonb
WHERE slug = 'studio' AND case_study IS NOT NULL;

UPDATE portfolio.work SET case_study = case_study || '{"solution": "The account journey starts in a dedicated application: sign-in, recovery, MFA, profile and provider management, then a validated return to the requesting product. I integrated Supabase Auth and built the shared SSR session, safe-return and logout contracts consumed by Studio and Admin.", "outcome": "Account entry and recovery have a consistent destination across products. Studio and Admin consume the resulting session and retain responsibility for their own route and resource permissions."}'::jsonb
WHERE slug = 'auth' AND case_study IS NOT NULL;

UPDATE portfolio.work SET case_study = replace(case_study::text, '87 utilities and nine games', 'a growing catalog of utilities and games')::jsonb WHERE slug = 'studio';

UPDATE portfolio.writing_posts SET
  content = '
# Why I Build Beyond the Ticket

The first question I ask about a feature is no longer “How do I code this?” It is “What has to be true for this to work for a real person?”

That change sounds small. It has changed almost every decision I make—from how I shape an interface to where I put an authorization check, what I measure after release, and whether a feature belongs in the product at all.

This is the short version of how I got there.

## The lesson arrived before the software

Before my first engineering role, I worked with a nonprofit team coordinating field campaigns and speaking with families directly. The work was not technical, but it exposed a product truth that technical teams can miss: the request described in a meeting is rarely the whole problem experienced by the person.

A form may collect every required field and still leave someone unsure about what happens next. A process may be correct on paper and still create avoidable effort. That gap between a delivered output and a useful outcome became the lens I later brought to software.

```mermaid
flowchart LR
  A[Field work<br/>Listen to the real problem] --> B[Full-stack engineering<br/>Connect every layer]
  B --> C[Product workflows<br/>Measure the outcome]
  C --> D[Independent products<br/>Own the complete path]
```

## Full stack showed me the chain of consequences

In 2023, I joined HighRadius as a Software Development Intern and completed a six-month engineering training program covering React, Java, Spring, Hibernate, and Kubernetes. I built an invoice management application with search and pagination as a full-stack training project.

A button can depend on validation, authorization, a database constraint, a service response, and an operational decision the interface never reveals. A database choice that appears local can constrain every workflow added later. Once I could see that chain, “my part works” stopped feeling like a complete definition of done.

## Product work changed what success meant

When I moved into an Associate Product Engineer role in 2025, the work came closer to operational outcomes. I began working on revenue-cycle-management workflows where automation, realtime information, and clear interfaces can reduce manual effort and prevent errors.

The useful questions became more concrete:

- Did the workflow remove a step or add one?
- Can the user understand the current state?
- What happens when a request partially fails?
- Is the audit trail strong enough to trust?
- Did the release improve the work, or only change the screen?

The framework still mattered, but only as a means to improve the workflow.

## Independent building removed the handoffs

On December 7, 2025, I made the first commit to the current monorepo behind this portfolio. That date marks the platform repository, rather than the beginning of my engineering career. I wanted a place where I could not hand an incomplete question to another team.

The public site had to explain the work. Studio had to turn experiments into usable products. Admin had to make content and operations manageable. Auth had to protect entry, recovery, MFA, and account security. One Supabase project had to support those products without blurring their data ownership.

Every missing decision came back to me:

| Layer | The question I had to answer |
| --- | --- |
| Product | Who is this for, and what should it help them finish? |
| Interface | What does the person need to understand right now? |
| Trust | Which input can be accepted, and which must be verified? |
| Data | Who owns the record, and what keeps that true? |
| Performance | What does the user actually wait for? |
| Operations | How will this be edited, deployed, observed, and changed? |

That is why the platform became more valuable to me than a collection of demos. It is a place to practice responsibility across the whole system.

## The work became clearer when I started showing decisions

A screenshot proves that a page exists. It does not explain why the product is shaped that way.

The Work section of this portfolio shows the products. Writing shows the reasoning behind them: why I split one application into four product surfaces, how the CMS moves content from an authenticated editor to a public page, what actually reduced initial JavaScript, and why database-backed interactions felt slow even when page metrics looked healthy.

Each story follows the same standard:

1. Name the problem in user terms.
2. Show the system that produced it.
3. Explain the decision and the rejected shortcut.
4. Provide evidence where a measurable result exists.
5. Be honest about the remaining tradeoff.

## The principle I keep returning to

I like the whole problem, not only the screen.

That does not mean every project should become complicated. It means the simplest useful version must still respect the person, the data, the trust boundary, the failure mode, and the work required to keep it running.

That is the kind of engineer I am becoming: someone who can move from an ambiguous problem to a dependable product and explain the decisions in between.

[See the products I have built](/work), or continue with [what product ownership looks like in practice](/writing/from-shipping-features-to-owning-the-whole-product).
'
WHERE slug = 'why-i-keep-building';

UPDATE portfolio.writing_posts SET
  content = '# How I Turned Cloudflare Analytics Into a Public Portfolio Feature

Cloudflare already knew how this portfolio moved across the web. The problem was that the useful part of that story lived inside a private provider dashboard.

I wanted visitors to see the same aggregate signals—traffic, global reach, caching, bandwidth, and real-user performance—without exposing a provider token, request logs, IP addresses, or another generic analytics embed.

The work looked like a charting task at first. It became a small product system: a server-only data boundary, bounded query shapes, normalized contracts, privacy thresholds, interactive geographic exploration, and a public route that had to feel like part of the Portfolio rather than a copied operations screen.

## The goal was not to copy a dashboard

The Cloudflare dashboard was the starting reference because it made several useful signals easy to scan:

| Signal | What it explains |
| --- | --- |
| Unique visitors | Approximate audience reach for the selected period |
| Total requests | All edge requests served for the zone |
| Cache efficiency | How much transferred data Cloudflare served from cache |
| Global reach | Where aggregate requests arrived from |
| Web Vitals | How the site behaved in measured real browsers |

But copying the provider screen would have copied the wrong product context. Cloudflare is an operational console. This page belongs to a public editorial portfolio.

The useful constraint was therefore: preserve the information architecture, not the chrome.

## Architecture at a glance

```mermaid
flowchart LR
  Visitor["Visitor"] --> Page["Next.js /analytics"]
  Page --> Server["Server-only analytics layer"]
  Server --> Cloudflare["Cloudflare GraphQL"]
  Server --> Cache["15-minute cache"]
```

The browser never calls Cloudflare. It asks the Portfolio route for a page, and the server performs both the edge-traffic and browser-experience queries while rendering that page.

That decision keeps the integration small and makes the security boundary obvious: credentials stop at the server module; only aggregate numbers reach the interactive components.

## Keep the token behind the rendering boundary

The provider integration reads server-only Cloudflare credentials and identifiers. None uses a public environment prefix, none is serialized into page data, and none appears in a client bundle.

The token is deliberately narrow. It can read analytics for the configured account and zone, but it cannot edit DNS, deployments, or account administration. A public analytics page should reveal the minimum useful result, not the credentials or raw events used to calculate it.

The traffic contract contains only:

- a fixed range and granularity;
- start, end, and generation timestamps;
- aggregate chart buckets;
- aggregate totals and country-level request summaries.

The browser-experience contract contains P75 measurements and quality distributions for LCP, INP, CLS, FCP, and TTFB. There are no visitor identities, IP addresses, paths, user agents, or request-level records in either contract.

## Three ranges required bounded query shapes

The interface offers 24 Hours, 7 Days, and 30 Days. Treating those as one query with a different start date would be simple, but it would produce the wrong grain and run into hourly-query duration limits.

The 24-hour view uses hourly groups. Its end is rounded down to the latest complete UTC hour, and its start is exactly 24 hours earlier. That avoids presenting a partial current-hour bucket beside complete hours as though they were comparable.

The 7-day and 30-day views use daily groups. They include the current UTC date and request only the number of buckets the interface can display.

```mermaid
sequenceDiagram
  participant V as Visitor
  participant N as Next.js route
  participant C as Range cache
  participant F as Cloudflare GraphQL

  V->>N: GET /analytics?range=30d
  N->>N: Accept only 24h, 7d, or 30d
  N->>C: Read traffic and RUM snapshots
  alt Cache hit
    C-->>N: Reuse normalized data
  else Cache miss
    C->>F: Query aggregate range groups
    F-->>C: Traffic and Web Vital results
    C-->>N: Cache for 15 minutes
  end
  N-->>V: Render the public dashboard
```

Invalid or repeated query parameters do not create arbitrary provider queries. The parser chooses the first value, accepts only the three known ranges, and otherwise falls back to 24 hours. That fixed input set bounds the cache and provider workload at the same time.

## Normalize provider data once

Cloudflare returns hourly and daily groups with different dimension names. The chart layer should not need to know whether a point came from `datetime` or `date`.

The server maps both responses into one traffic point shape:

```text
bucket, visitors, requests, cachedPercent, bytes, cachedBytes
```

It also keeps the provider''s aggregate total for unique visitors instead of adding unique counts across time buckets. The same visitor can appear in several hours or days, so those bucket values are not safely additive.

Cache percentage is derived from transferred bytes:

```text
cached bytes / total bytes × 100
```

That matches the bandwidth story shown beside total data served and data cached. A zero-byte period returns zero rather than an invalid percentage.

The Web Vital response needs another normalization step. Cloudflare returns duration quantiles in microseconds, so the server converts them to milliseconds once. CLS remains unitless. The UI receives one stable P75 value per metric and does not reproduce provider-specific conversions.

## P75 makes field performance honest

A single average can hide a slow tail. The experience section therefore uses the 75th percentile: three out of four measured visits were this fast or faster, while the slowest quarter took longer.

The dashboard exposes five signals:

- Largest Contentful Paint for when the main content becomes visible;
- Interaction to Next Paint for responsiveness after interaction;
- Cumulative Layout Shift for visual stability;
- First Contentful Paint for the first visible content;
- Time to First Byte for when the server starts responding.

Each metric is classified as good, needs improvement, or poor against an explicit threshold. Visitors can select one metric at a time to inspect its trend and measured experience mix rather than reading five competing lines in one chart.

This data is field data, not a synthetic lab run. Missing measurements stay missing, and the interface says when Cloudflare is still collecting enough evidence.

## Global reach without a surveillance table

Edge traffic also provides aggregate country totals for requests, bytes, and threat signals. A world map is a better public explanation of reach than a long ranked list, but it still needs useful interaction.

Hovering or focusing a country shows a compact high-contrast tooltip with requests, data served, and threat signals. Selecting a country updates an animated inspector beside the map with:

- request volume and share of total traffic;
- data served and average response size;
- threat-request count;
- available country-level Web Vitals.

Country-level browser performance is withheld until Cloudflare has at least ten measured visits for that country. That threshold avoids presenting an unstable tiny sample as a meaningful performance result.

The map is keyboard-operable, its countries expose descriptive labels, and selection is not encoded by colour alone.

## Make different quantities look different

The first chart pass used two lines on one plot with separate left and right axes. It saved space, but it also made the reader decode two scales and two similar shapes before understanding the story.

The revised traffic card uses aligned small multiples instead:

- requests are coral bars on their own scale;
- unique visitors are a blue area on a separate scale;
- both plots share the same time order;
- direct labels state that each value is measured per interval.

The delivery card uses a stacked area for cached and uncached bandwidth. The shape now communicates composition, not just two unrelated trends.

This removed the unexplained right-hand axis and made every chart answer one question. It also made the encodings intentionally different: bars for volume, area for audience trend, and stacked area for delivery composition.

## Tooltips are part of the information design

The early tooltip used the same muted blue as one of the series. Blue text over a blue surface looked consistent in isolation but lost contrast exactly when the reader needed precision.

All analytics tooltips now use a cream surface, dark text, a muted blue border, and a restrained offset shadow. The treatment is shared by traffic charts, delivery charts, the map, and Web Vital charts.

The tooltip reports a date plus the relevant formatted value. It does not force the reader to infer units from colour or from a distant axis label.

## Cache the provider read without hiding freshness

Analytics do not need to hit Cloudflare on every page view. Each fixed range is cached on the server for 15 minutes.

The cache reduces provider traffic, keeps the page responsive, and creates only three bounded entries. The interface shows when the snapshot was generated and labels times in UTC, so the optimization does not pretend the data is real-time to the second.

This is a useful distinction: fresh enough for a public trend view is not the same requirement as fresh enough for an incident console.

## Make failure safe and boring

Provider integrations fail. A token can be missing, Cloudflare can return an error, or the response can omit a usable result.

Those cases return a small internal failure reason and render a calm unavailable or collecting state. The public page does not expose provider messages, configuration details, or stack traces. The rest of the Portfolio remains usable.

The server logs only the response status or error type needed for diagnosis. It does not log credentials or provider payloads.

Traffic and browser-experience reads also fail independently. A temporary RUM problem should not erase otherwise valid traffic analytics.

## Turn operational data into Portfolio UI

The first implementation followed the Cloudflare reference too literally: dark charcoal panels, pale blue charts, and rounded dashboard cards. The data was correct, but the page felt borrowed.

I kept the scan pattern and changed the visual language around it:

- cream paper for the editorial frame and tooltip surfaces;
- a pale sky field for the data section;
- black rules instead of floating dark cards;
- signal coral for selection, indices, bars, and cached data;
- muted blue for visitor and uncached bandwidth areas;
- the Portfolio serif for large totals and headings;
- the existing sans face for controls, axes, and metadata.

Recharts handles the traffic and Web Vital charts. `react-simple-maps` and `world-atlas` power the geographic view. Decorative chart animations are disabled, while the selected-country panel uses restrained motion to make the state change understandable.

On small screens, cards and the country inspector stack into one column. The range control spans the available width, labels stay attached to their plots, and the page avoids horizontal overflow.

## Navigation made it a product surface

A route can be public and still be practically invisible.

The first release had `/analytics`, metadata, sitemap coverage, and a link from the GitHub activity section, but it was missing from primary navigation. That made the feature feel secondary even though the page itself was complete.

The GitHub activity section links to Analytics. The route mapper owns `/analytics`, and the page has its own metadata and sitemap coverage. Its public entry stays separate from the private provider configuration.

The mobile menu places each description below its label so longer notes remain readable on small screens.

## Ship with evidence, not a screenshot

The implementation was validated at several layers:

- unit tests for range parsing, query windows, cache percentage, byte formatting, RUM duration conversion, Web Vital ratings, route mapping, and duplicate-free navigation;
- strict TypeScript and lint checks;
- architecture, identity, SEO, service-role, source-health, dead-code, and documentation checks;
- the production build and remote quality workflow;
- browser checks for all three ranges, chart tooltips, map selection, country detail, Web Vital selection, mobile layout, and console errors;
- preview and production deployments tied to exact Git commits;
- canonical-domain smoke tests after the production deployment became ready.

The final verification was not “a deployment started.” It was that the live page rendered aggregate Cloudflare data, the map and selectors responded, the chart scales were understandable, tooltips remained readable, and the console stayed clean.

## The result

The Portfolio now has a public analytics page that explains traffic, delivery, geographic reach, security signals, and real-user experience without exposing the private machinery behind them.

The interesting part was not drawing graphs. It was deciding where the token stops, how time ranges become bounded queries, which totals can be safely aggregated, when a sample is too small to publish, how stale or missing data is communicated, and how a provider-shaped dashboard becomes a product-owned experience.

That is the difference between displaying data and shipping a data feature.

[View the live analytics page](/analytics?range=30d) or [read how the Portfolio CMS keeps one source of truth](/writing/portfolio-cms-with-one-source-of-truth).
'
WHERE slug = 'turning-cloudflare-analytics-into-a-public-portfolio-feature';

UPDATE portfolio.writing_posts SET
  excerpt = 'How public metadata and discovery catalogs help agents understand the Portfolio, its content and its authentication boundaries.'
WHERE slug = 'making-the-portfolio-discoverable-to-agents';
