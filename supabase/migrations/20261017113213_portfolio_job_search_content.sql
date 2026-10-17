-- Portfolio job-search copy. Apply with the matching renderer release.
-- Content only: no schema or authorization changes.
BEGIN;
DO $portfolio_copy$
DECLARE changed integer;
BEGIN
  UPDATE portfolio.hero
  SET headline = 'Software Engineer',
      tagline = 'Full-time roles · Relocation · Remote',
      blurb = 'I build workflows, dashboards, reporting, and automation across CodeSync and Charge Capture at Neuraoak. My work spans React and Next.js interfaces, data access, integrations, and shared components.',
      availability = 'Available in 30 days',
      resume_url = 'https://jayantgoyal.com/Jayant-Goyal-Software-Engineer.pdf',
      seo_description = 'Jayant Goyal, Software Engineer and Associate Product Engineer at Neuraoak. Work across CodeSync and Charge Capture, plus personal projects in Next.js and Supabase. Available in 30 days.'
  WHERE github_username = 'goyal1510';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one hero record; found %', changed; END IF;
  UPDATE portfolio.section_content
  SET accent = 'Download résumé',
      supporting_text = 'Full-time opportunities',
      labels = '{"factBuilding": "Open to", "factWorkingAs": "Current role", "factBasedIn": "Based in"}'::jsonb
  WHERE section_key = 'hero';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one section_content record; found %', changed; END IF;
  UPDATE portfolio.section_content
  SET eyebrow = 'Insurance AR page-load time',
      headline = '15s → 2s · approximately 87% lower',
      accent = 'Payer APIs and ERA/EOB extraction',
      description = '70% fewer manual claim checks',
      labels = '{"deliveryLabel": "Shared-component consolidation", "deliveryValue": "30% less feature-development time"}'::jsonb,
      supporting_text = 'Selected professional results'
  WHERE section_key = 'engineering';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one section_content record; found %', changed; END IF;
  UPDATE portfolio.section_content
  SET eyebrow = 'Professional work',
      headline = 'CodeSync and Charge Capture',
      description = 'Workflows, dashboards, KPIs, productivity and quality reports, integrations, and automation at Neuraoak.'
  WHERE section_key = 'experience';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one section_content record; found %', changed; END IF;
  UPDATE portfolio.section_content
  SET eyebrow = 'Personal projects',
      headline = 'Studio, Admin, and Auth Platform',
      description = 'Three personal projects in one four-app monorepo. This portfolio connects the work and reads its content from a private CMS.',
      accent = 'View all work',
      supporting_text = 'Personal deployments on Vercel, managed in a Turborepo monorepo.',
      labels = '{"countNoun": "case studies"}'::jsonb
  WHERE section_key = 'work';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one section_content record; found %', changed; END IF;
  UPDATE portfolio.section_content
  SET eyebrow = 'Skills',
      headline = 'Tools I use and work I can explain',
      description = 'Languages, frontend development, data, integrations, testing, and delivery. Project evidence appears in the work above.'
  WHERE section_key = 'skills';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one section_content record; found %', changed; END IF;
  UPDATE portfolio.section_content
  SET description = 'Jayant Goyal is an Associate Product Engineer at Neuraoak, building workflows, reporting, and automation across CodeSync and Charge Capture. Education, experience, and skills.',
      accent = 'Working approach'
  WHERE section_key = 'about';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one section_content record; found %', changed; END IF;
  UPDATE portfolio.section_content
  SET headline = 'Let’s discuss a software engineering role.',
      accent = 'Contact',
      description = 'Open to full-time roles, relocation, and remote work. Available in 30 days.',
      supporting_text = 'Email me'
  WHERE section_key = 'contact';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one section_content record; found %', changed; END IF;
  UPDATE portfolio.section_content
  SET headline = 'Résumé',
      description = 'Jayant Goyal · Software Engineer. Experience, personal projects, skills, and education in the current approved résumé.',
      supporting_text = 'This PDF is exported from the live résumé document. Download it or read the preview below.'
  WHERE section_key = 'resume';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one section_content record; found %', changed; END IF;
  UPDATE portfolio.section_content
  SET headline = 'Technical notes from the work',
      description = 'Notes on personal-project performance, publishing, development environments, and application boundaries.'
  WHERE section_key = 'writing';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one section_content record; found %', changed; END IF;
  UPDATE portfolio.section_content
  SET headline = 'Public code and contribution history',
      description = 'Browse the repository for the personal projects. Contribution counts provide activity context, not a measure of engineering ability.'
  WHERE section_key = 'github_activity';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one section_content record; found %', changed; END IF;
  UPDATE portfolio.section_content
  SET headline = 'Context, contribution, and results',
      accent = 'Discuss a software engineering role.',
      description = 'Professional work and personal projects, with the scope of my contribution and the available evidence.',
      supporting_text = 'The résumé gives the concise version; the case study gives context.'
  WHERE section_key = 'case-studies';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one section_content record; found %', changed; END IF;
  UPDATE portfolio.about
  SET headline = 'Software engineering across interfaces, data, and automation.',
      objective = 'I am an Associate Product Engineer at Neuraoak, contributing across CodeSync and Charge Capture. I am open to full-time software engineering roles, relocation, and remote work.',
      summary = 'I build the workflow, connect the data, and check the result.',
      story = ARRAY['My professional work includes workflows, dashboards, KPIs, productivity and quality reports, shared components, integrations, and automation. Insurance AR workflows and queues are one area I own, alongside charge-posting automation.', 'Dec 2023 – Mar 2025: full-stack upskilling and personal projects, including Internshala Full Stack Development training from Jul 2024.', 'Studio, Admin, and Auth Platform are personal projects. They share a monorepo with this Next.js portfolio and its Supabase-backed CMS.']::text[],
      personal = '[{"label": "Location", "value": "Hyderabad, India"}, {"label": "Availability", "value": "Available in 30 days"}, {"label": "Current role", "value": "Associate Product Engineer"}, {"label": "Degree", "value": "B.Tech, Computer Science and Engineering"}]'::jsonb,
      principles = '[{"title": "Explain the contribution", "copy": "Describe the workflow and the part I built before listing the stack."}, {"title": "Keep results in context", "copy": "Distinguish my changes from platform-level volume and uptime."}, {"title": "Make the work inspectable", "copy": "Link personal-project source and public artifacts; keep employer implementation details private."}]'::jsonb
  WHERE headline = 'I like the whole problem, not only the screen.';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one about record; found %', changed; END IF;
  UPDATE portfolio.experience
  SET company = 'Neuraoak Technologies Pvt Ltd',
      period = 'Mar 2025 – Present',
      summary = 'Contributed across CodeSync and Charge Capture: product workflows, dashboards, KPIs, productivity and quality reports, shared components, integrations, and automation.',
      bullets = ARRAY['Owned Insurance AR workflows and queues. Reduced Insurance AR page-load time from approximately 15 seconds to 2 seconds—approximately 87% lower—through selective field fetching, TTL caching, queue optimization, and warm/cold-start handling.', 'Reduced manual claim checks by 70% through payer API integrations and ERA/EOB extraction.', 'Built charge-posting automation integrating with Tebra through API and UI automation.', 'Implemented Supabase RLS-based tenant isolation across development, staging, and production environments.', 'Consolidated duplicated monorepo components into shared components, reducing feature-development time by 30%.', 'Contributed to a platform processing 2,500+ claims per month for one client, with 99.2% platform uptime. These are platform-level results, not individual output or a capacity or SLA claim.']::text[]
  WHERE company = 'Neuraoak Technologies Private Limited';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one experience record; found %', changed; END IF;
  UPDATE portfolio.experience
  SET company = 'HighRadius Technologies',
      period = 'May 2023 – Nov 2023',
      summary = 'Completed a six-month engineering training program covering React, Java, Spring, Hibernate, and Kubernetes; built an invoice management application with search and pagination as a full-stack training project.',
      bullets = ARRAY['Training program; no production employment or enterprise-client delivery is claimed.']::text[]
  WHERE company = 'HighRadius Technologies Private Ltd.';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one experience record; found %', changed; END IF;
  UPDATE portfolio.education
  SET school = 'Kalinga Institute of Industrial Technology (KIIT)',
      degree = 'B.Tech, Computer Science and Engineering',
      period = 'Jul 2020 – May 2024',
      location = 'Bhubaneswar'
  WHERE school = 'Kalinga Institute of Industrial Technology, Bhubaneshwar';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one education record; found %', changed; END IF;
  UPDATE portfolio.skill_categories
  SET title = 'Engineering practice',
      description = 'Workflows, shared components, performance optimization, payer integrations, ERA/EOB extraction, and Tebra API/UI automation.'
  WHERE title = 'Product Engineering';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one skill_categories record; found %', changed; END IF;
  UPDATE portfolio.skill_categories
  SET description = 'React, Next.js, Tailwind CSS, and Framer Motion for application interfaces.'
  WHERE title = 'Frontend & Interaction';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one skill_categories record; found %', changed; END IF;
  UPDATE portfolio.skill_categories
  SET description = 'Node.js, PostgreSQL, and Supabase Auth, RLS, Realtime, and Storage.'
  WHERE title = 'Backend & Data';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one skill_categories record; found %', changed; END IF;
  UPDATE portfolio.skill_categories
  SET description = 'Git, CI/CD, Turborepo, and Google Cloud (GCP). Vercel for personal projects; Docker for local Supabase environments and migrations.'
  WHERE title = 'Tooling & Delivery';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one skill_categories record; found %', changed; END IF;
  UPDATE portfolio.skill_categories
  SET description = 'TypeScript, JavaScript, C++, and SQL.'
  WHERE title = 'Languages';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one skill_categories record; found %', changed; END IF;
  UPDATE portfolio.skills
  SET is_visible = false
  WHERE name = 'Java';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one skills record; found %', changed; END IF;
  UPDATE portfolio.skills
  SET is_visible = false
  WHERE name = 'Python';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one skills record; found %', changed; END IF;
  UPDATE portfolio.skills
  SET is_visible = false
  WHERE name = 'Redux';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one skills record; found %', changed; END IF;
  UPDATE portfolio.skills
  SET name = 'API integrations',
      evidence = 'Payer integrations and ERA/EOB extraction; Tebra API/UI automation.'
  WHERE name = 'REST APIs';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one skills record; found %', changed; END IF;
  UPDATE portfolio.skills
  SET evidence = 'Backend development with Node.js.'
  WHERE name = 'Node.js';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one skills record; found %', changed; END IF;
  UPDATE portfolio.skills
  SET name = 'Vercel (personal projects)',
      evidence = 'Deployments for personal applications.'
  WHERE name = 'Vercel';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one skills record; found %', changed; END IF;
  UPDATE portfolio.skills
  SET name = 'Vitest',
      evidence = 'Automated tests in the personal-project monorepo.'
  WHERE name = 'Quality gates';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one skills record; found %', changed; END IF;
  UPDATE portfolio.skills
  SET name = 'Workflow implementation',
      evidence = 'Workflows across CodeSync and Charge Capture.'
  WHERE name = 'Product discovery';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one skills record; found %', changed; END IF;
  UPDATE portfolio.skills
  SET name = 'Shared components',
      evidence = 'Consolidated duplicated monorepo components into shared components.'
  WHERE name = 'Design systems';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one skills record; found %', changed; END IF;
  UPDATE portfolio.skills
  SET name = 'Performance optimization',
      evidence = 'Insurance AR page-load improvements through selective field fetching, caching, queue optimization, and warm/cold-start handling.'
  WHERE name = 'State design';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one skills record; found %', changed; END IF;
  UPDATE portfolio.skills
  SET name = 'Payer integrations',
      evidence = 'Payer APIs and ERA/EOB extraction for claim checks.'
  WHERE name = 'Public SEO & discovery';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one skills record; found %', changed; END IF;
  UPDATE portfolio.skills
  SET name = 'Dashboards and reports',
      evidence = 'KPIs, productivity reports, and quality reports across CodeSync and Charge Capture.'
  WHERE name = 'Product analytics';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one skills record; found %', changed; END IF;
  UPDATE portfolio.work
  SET name = 'CodeSync and Charge Capture',
      eyebrow = 'Professional work · Neuraoak',
      short_description = 'At Neuraoak, I contributed workflows, dashboards, reporting, shared components, integrations, and automation across CodeSync and Charge Capture. Insurance AR workflows and queues are one area of ownership.',
      impact = 'Observed platform volume: 2,500+ claims per month for one client; 99.2% platform uptime. These are platform-level results.',
      year_label = 'Mar 2025 – Present',
      case_study = '{"problem": "Insurance AR workflows and queues needed faster page loads. Claim checks also required manual work that could be reduced through integrations. These are specific examples within my broader work across CodeSync and Charge Capture.", "solution": "As Associate Product Engineer at Neuraoak, I contributed product workflows, dashboards, KPIs, productivity and quality reports, shared components, integrations, and automation across both products. I owned Insurance AR workflows and queues and built charge-posting automation.", "architecture": "The work uses React, Next.js, TypeScript, and Supabase. Insurance AR page-load improvements included selective field fetching, TTL caching, queue optimization, and warm/cold-start handling. Payer API integrations and ERA/EOB extraction reduced manual claim checks. Tebra charge posting combines API and UI automation.", "decisions": [{"title": "Page-load optimization", "detail": "Selective field fetching, TTL caching, queue optimization, and warm/cold-start handling contributed to the Insurance AR load-time result."}, {"title": "Claim-check automation", "detail": "Payer API integrations and ERA/EOB extraction reduced manual claim checks."}], "security": "I implemented Supabase RLS-based tenant isolation across development, staging, and production environments. This public account stays at the category level and omits internal schemas, policy logic, client information, and restricted code.", "outcome": "- Insurance AR page-load time: approximately 15 seconds → 2 seconds, approximately 87% lower elapsed time.\n- Manual claim checks: reduced by 70% through payer API integrations and ERA/EOB extraction.\n- Feature-development time: reduced by 30% through shared-component consolidation.\n- Observed platform volume: 2,500+ claims per month for one client. This is platform volume, not my individual output or a load-tested capacity.\n- Platform uptime: 99.2%. This is a platform-level result, not an SLA or a claim of sole responsibility.\n\nThese figures describe different scopes. No separate Charge Capture impact figure is claimed.", "tradeoffs": "The page-load result describes elapsed time, not throughput. Several changes contributed; this account does not rank their individual effects. Platform volume and uptime describe the platform rather than my personal output. Employer implementation details remain private.", "next_improvement": "For a future revision, I would add a non-confidential account of the measurement conditions and the limits of each comparison, subject to employer permission."}'::jsonb,
      image_alt = 'Public CodeSync marketing website.',
      tags = ARRAY['React', 'Next.js', 'TypeScript', 'Supabase', 'API integrations']::text[]
  WHERE slug = 'codesync';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one work record; found %', changed; END IF;
  UPDATE portfolio.work
  SET eyebrow = 'Personal project',
      short_description = 'A multi-product suite covering files, tools, games, and workspaces.',
      contribution = 'I built the suite and integrated Supabase Auth and RLS for authentication and data-access controls.',
      year_label = 'Jun 2024',
      impact = 'Public application and source code.',
      tags = ARRAY['Next.js', 'Supabase Auth', 'PostgreSQL and RLS']::text[],
      case_study = '{"problem": "A multi-product suite covering files, tools, games, and workspaces.", "solution": "I built the suite and integrated Supabase Auth and RLS for authentication and data-access controls.", "architecture": "This personal project shares a four-app Next.js monorepo with the portfolio. The implementation uses Next.js, Supabase Auth, PostgreSQL and RLS.", "decisions": [{"title": "Application scope", "detail": "A multi-product suite covering files, tools, games, and workspaces."}, {"title": "My contribution", "detail": "I built the suite and integrated Supabase Auth and RLS for authentication and data-access controls."}], "security": "Supabase authentication and RLS support access control. Restricted implementation details are omitted from this public explanation.", "outcome": "Public application and source code.", "tradeoffs": "One suite shares navigation and authentication across different tool types. Tools and workspaces still require different persistence and access rules.", "next_improvement": "I would prioritize regression coverage for authenticated file and workspace flows."}'::jsonb
  WHERE slug = 'studio';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one work record; found %', changed; END IF;
  UPDATE portfolio.work
  SET eyebrow = 'Personal project',
      short_description = 'A private CMS for portfolio content, roles, and publishing.',
      contribution = 'I built the CMS and integrated Supabase RLS and validation for access-controlled content administration.',
      year_label = 'Sep 2024',
      impact = 'Public source code and screenshots; the CMS requires authorized access.',
      tags = ARRAY['Next.js', 'Supabase RLS', 'Validation']::text[],
      case_study = '{"problem": "A private CMS for portfolio content, roles, and publishing.", "solution": "I built the CMS and integrated Supabase RLS and validation for access-controlled content administration.", "architecture": "This personal project shares a four-app Next.js monorepo with the portfolio. The implementation uses Next.js, Supabase RLS, Validation.", "decisions": [{"title": "Application scope", "detail": "A private CMS for portfolio content, roles, and publishing."}, {"title": "My contribution", "detail": "I built the CMS and integrated Supabase RLS and validation for access-controlled content administration."}], "security": "Supabase authentication and RLS support access control. Restricted implementation details are omitted from this public explanation.", "outcome": "Public source code and screenshots; the CMS requires authorized access.", "tradeoffs": "A separate CMS adds deployment and shared-contract maintenance alongside the public site.", "next_improvement": "I would add content preview before publishing."}'::jsonb
  WHERE slug = 'admin';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one work record; found %', changed; END IF;
  UPDATE portfolio.work
  SET name = 'Auth Platform',
      eyebrow = 'Personal project',
      short_description = 'An account-security application for OAuth sign-in, multi-factor authentication, recovery, and sessions.',
      contribution = 'I integrated Supabase-provided authentication features and implemented session management using Supabase SSR.',
      year_label = 'Jan 2025',
      impact = 'Public account-security application and source code. Supabase provides the authentication features.',
      tags = ARRAY['Supabase Auth', 'Supabase SSR', 'Next.js']::text[],
      case_study = '{"problem": "An account-security application for OAuth sign-in, multi-factor authentication, recovery, and sessions.", "solution": "I integrated Supabase-provided authentication features and implemented session management using Supabase SSR.", "architecture": "This personal project shares a four-app Next.js monorepo with the portfolio. Supabase Auth provides OAuth, MFA, and recovery; my contribution is application integration and Supabase SSR session management.", "decisions": [{"title": "Provider integration", "detail": "Integrated Supabase-provided OAuth, MFA, and recovery."}, {"title": "Session management", "detail": "Implemented session management using Supabase SSR."}], "security": "Supabase authentication and RLS support access control. Restricted implementation details are omitted from this public explanation.", "outcome": "Public account-security application and source code. Supabase provides the authentication features.", "tradeoffs": "Shared authentication flows reduce duplication; each application still needs its own data-access checks.", "next_improvement": "I would expand regression coverage for recovery, MFA, and logout."}'::jsonb,
      github_link = 'https://github.com/goyal1510/jayantgoyal/tree/main/apps/auth/web'
  WHERE slug = 'auth';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one work record; found %', changed; END IF;
  UPDATE portfolio.work
  SET eyebrow = 'Personal portfolio',
      year_label = 'Apr 2024',
      short_description = 'The site connecting my professional work and personal projects, built with Next.js and a Supabase-backed CMS.',
      contribution = 'I built the portfolio and connected it to the private Admin CMS.',
      impact = 'Public source code, published pages, and the live résumé are available to inspect.',
      case_study = '{"problem": "The portfolio needs to explain professional work and personal projects clearly while keeping mutable content in one CMS.", "solution": "I built the Next.js portfolio and connected it to the private Admin CMS. Shared contracts keep the editor and public reader aligned. The site connects the work rather than presenting the applications as separate businesses.", "architecture": "Server-rendered pages read published Supabase CMS content. The monorepo contains Portfolio, Studio, Admin, and Auth. Personal deployments use Vercel and Turborepo.", "decisions": [{"title": "One content source", "detail": "The public site reads canonical CMS content without a duplicated static fallback catalog."}, {"title": "Separate public reads and editing", "detail": "Admin validates and authorizes content changes; Portfolio reads public content without a service-role key."}], "security": "Privileged editing stays in Admin. The public site uses explicit public reads, contact validation, and provider calls on the server.", "outcome": "The public site connects professional work, three personal projects, Writing, contact information, and the live approved résumé. Source code is public.", "tradeoffs": "CMS reads and caching add operational dependencies. The current cache can briefly serve earlier copy after an edit.", "next_improvement": "I would add a content preview and field-level diff in Admin before publication."}'::jsonb
  WHERE slug = 'portfolio';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one work record; found %', changed; END IF;
  UPDATE portfolio.writing_posts
  SET content = '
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

When I moved into a Associate Product Engineer role in 2025, the work came closer to operational outcomes. I began working on revenue-cycle-management workflows where automation, realtime information, and clear interfaces can reduce manual effort and prevent errors.

The useful questions became more concrete:

- Did the workflow remove a step or add one?
- Can the user understand the current state?
- What happens when a request partially fails?
- Is the audit trail strong enough to trust?
- Did the release improve the work, or only change the screen?

The framework still mattered, but only as a means to improve the workflow.

## Independent building removed the handoffs

On December 7, 2025, I made the first commit to the platform behind this portfolio. I wanted a place where I could not hand an incomplete question to another team.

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
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Expected one writing_posts record; found %', changed; END IF;
END;
$portfolio_copy$;
COMMIT;
