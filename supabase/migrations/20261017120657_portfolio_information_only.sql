-- Information-only corrections using the approved resume and owner-supplied dates.
-- Existing UI, placement, order, links, media, and resume delivery are unchanged.
-- Fingerprints prevent overwriting concurrent content edits.
BEGIN;
DO $portfolio_information$
DECLARE changed integer;
BEGIN
  UPDATE portfolio.hero AS t
  SET headline = 'Software Engineer',
      blurb = 'Software engineer contributing workflows, dashboards, reporting, integrations, and automation across CodeSync and Charge Capture at Neuraoak. My work spans React and Next.js interfaces, data access, and shared components.',
      tagline = 'Full-time roles · Relocation · Remote',
      availability = 'Available in 30 days',
      seo_description = 'Jayant Goyal is a Software Engineer and Associate Product Engineer at Neuraoak, contributing across CodeSync and Charge Capture. Explore professional work and personal projects. Available in 30 days.'
  WHERE t.github_username = 'goyal1510'
    AND md5(jsonb_build_object('headline', t.headline, 'blurb', t.blurb, 'tagline', t.tagline, 'availability', t.availability, 'seo_description', t.seo_description)::text) = '205f517cde49c861498b1ab9bba22ddc';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: hero operation 0'; END IF;
  UPDATE portfolio.section_content AS t
  SET labels = '{"factBasedIn": "Based in", "factBuilding": "Open to", "factWorkingAs": "Working as"}'::jsonb
  WHERE t.section_key = 'hero'
    AND md5(jsonb_build_object('labels', t.labels)::text) = 'e29712de5151b851286ae3ebd7ea4a15';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: section_content operation 1'; END IF;
  UPDATE portfolio.section_content AS t
  SET eyebrow = 'Insurance AR page-load time',
      headline = '15s → 2s · approximately 87% lower',
      accent = 'Payer APIs and ERA/EOB extraction',
      description = '70% fewer manual claim checks',
      labels = '{"deliveryLabel": "Shared-component consolidation", "deliveryValue": "30% less feature-development time"}'::jsonb
  WHERE t.section_key = 'engineering'
    AND md5(jsonb_build_object('eyebrow', t.eyebrow, 'headline', t.headline, 'accent', t.accent, 'description', t.description, 'labels', t.labels)::text) = '1c817cadefd916e1a1674e8f5441e379';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: section_content operation 2'; END IF;
  UPDATE portfolio.section_content AS t
  SET eyebrow = 'Work / Professional work and personal projects',
      headline = 'Professional work and personal projects',
      description = 'Professional contributions at Neuraoak alongside personal projects in a four-app monorepo. This portfolio connects the work.',
      supporting_text = 'Selected work',
      labels = '{"countNoun": "case studies"}'::jsonb
  WHERE t.section_key = 'work'
    AND md5(jsonb_build_object('eyebrow', t.eyebrow, 'headline', t.headline, 'description', t.description, 'supporting_text', t.supporting_text, 'labels', t.labels)::text) = 'c81eb3be640bbb8e61d80f47be90e08e';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: section_content operation 3'; END IF;
  UPDATE portfolio.section_content AS t
  SET headline = 'Have a software engineering role to discuss?',
      accent = 'Discuss a role',
      description = 'Open to full-time roles, relocation, and remote work. Available in 30 days.'
  WHERE t.section_key = 'contact'
    AND md5(jsonb_build_object('headline', t.headline, 'accent', t.accent, 'description', t.description)::text) = '418b3aa85fafbaabb347ba11d6756f47';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: section_content operation 4'; END IF;
  UPDATE portfolio.section_content AS t
  SET description = 'Professional engineering at Neuraoak and a six-month engineering training program at HighRadius.'
  WHERE t.section_key = 'experience'
    AND md5(jsonb_build_object('description', t.description)::text) = '7200eb56de8407381319d990e58f0aaa';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: section_content operation 5'; END IF;
  UPDATE portfolio.section_content AS t
  SET description = 'Current engineering skills, with earlier HighRadius training subjects labelled separately.'
  WHERE t.section_key = 'skills'
    AND md5(jsonb_build_object('description', t.description)::text) = 'f187b4a77f1e2f58e32a739fa8647c19';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: section_content operation 6'; END IF;
  UPDATE portfolio.section_content AS t
  SET description = 'Jayant Goyal: Associate Product Engineer at Neuraoak, with contributions across CodeSync and Charge Capture. Experience, skills, education, and personal projects.'
  WHERE t.section_key = 'about'
    AND md5(jsonb_build_object('description', t.description)::text) = '736da1988a4100574db218baaee1a1e5';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: section_content operation 7'; END IF;
  UPDATE portfolio.about AS t
  SET objective = 'I am a software engineer contributing across CodeSync and Charge Capture at Neuraoak. My work includes workflows, dashboards, KPIs, productivity and quality reports, integrations, automation, and shared components.',
      summary = 'I build interfaces, connect data and integrations, and improve operational workflows.',
      story = ARRAY['At Neuraoak, I contribute across CodeSync and Charge Capture as an Associate Product Engineer. Insurance AR workflows and queues are one area I own, alongside charge-posting automation.', 'Dec 2023 – Mar 2025: full-stack upskilling and personal projects, including Internshala Full Stack Development training from Jul 2024. Studio, Admin, and Auth Platform are personal projects in the same monorepo as this portfolio.']::text[],
      personal = '[{"label": "Location", "value": "Hyderabad, India"}, {"label": "Experience", "value": "Neuraoak since Mar 2025"}, {"label": "Current role", "value": "Associate Product Engineer"}, {"label": "Degree", "value": "B.Tech, Computer Science & Engineering"}]'::jsonb
  WHERE t.headline = 'I like the whole problem, not only the screen.'
    AND md5(jsonb_build_object('objective', t.objective, 'summary', t.summary, 'story', t.story, 'personal', t.personal)::text) = 'e314c430838a2a8f399a2217848f26a6';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: about operation 8'; END IF;
  UPDATE portfolio.experience AS t
  SET company = 'Neuraoak Technologies Pvt Ltd',
      period = 'Mar 2025 – Present',
      summary = 'Contributed across CodeSync and Charge Capture: product workflows, dashboards, KPIs, productivity and quality reports, shared components, integrations, and automation.',
      bullets = ARRAY['Owned Insurance AR workflows and queues. Reduced Insurance AR page-load time from approximately 15 seconds to 2 seconds—approximately 87% lower—through selective field fetching, TTL caching, queue optimization, and warm/cold-start handling.', 'Reduced manual claim checks by 70% through payer API integrations and ERA/EOB extraction.', 'Built charge-posting automation integrating with Tebra through API and UI automation.', 'Implemented Supabase RLS-based tenant isolation across development, staging, and production environments.', 'Consolidated duplicated monorepo components into shared components, reducing feature-development time by 30%.', 'Contributed to a platform processing 2,500+ claims per month for one client, with 99.2% platform uptime. These are platform-level results, not individual output or a capacity or SLA claim.']::text[]
  WHERE t.company = 'Neuraoak Technologies Private Limited'
    AND md5(jsonb_build_object('company', t.company, 'period', t.period, 'summary', t.summary, 'bullets', t.bullets)::text) = '356a3d582dacede94bb83738bcf36683';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: experience operation 9'; END IF;
  UPDATE portfolio.experience AS t
  SET company = 'HighRadius Technologies',
      period = 'May 2023 – Nov 2023',
      summary = 'Completed a six-month engineering training program covering React, Java, Spring, Hibernate, and Kubernetes; built an invoice management application with search and pagination as a full-stack training project.',
      bullets = ARRAY['The internship was an engineering training program. The invoice management application was a full-stack training project.']::text[]
  WHERE t.company = 'HighRadius Technologies Private Ltd.'
    AND md5(jsonb_build_object('company', t.company, 'period', t.period, 'summary', t.summary, 'bullets', t.bullets)::text) = '33e9e07b150455a2993586007657c650';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: experience operation 10'; END IF;
  UPDATE portfolio.education AS t
  SET school = 'Kalinga Institute of Industrial Technology (KIIT)',
      degree = 'B.Tech, Computer Science and Engineering',
      period = 'Jul 2020 – May 2024',
      location = 'Bhubaneswar'
  WHERE t.school = 'Kalinga Institute of Industrial Technology, Bhubaneshwar'
    AND md5(jsonb_build_object('school', t.school, 'degree', t.degree, 'period', t.period, 'location', t.location)::text) = 'b7ff68aeb0b778e48822eb58cbd9c15b';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: education operation 11'; END IF;
  UPDATE portfolio.skill_categories AS t
  SET description = 'TypeScript, JavaScript, C++, and SQL. Java appears below only as historical HighRadius training.'
  WHERE t.title = 'Languages'
    AND md5(jsonb_build_object('description', t.description)::text) = 'b00586bc113e6729c18ecce6715760de';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: skill_categories operation 12'; END IF;
  UPDATE portfolio.skill_categories AS t
  SET description = 'Google Cloud (GCP), Git, CI/CD, Turborepo, and Vitest. Vercel for personal projects; Docker for local Supabase environments and migrations.'
  WHERE t.title = 'Tooling & Delivery'
    AND md5(jsonb_build_object('description', t.description)::text) = 'a22afb7782d13c2379608edb116106c9';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: skill_categories operation 13'; END IF;
  UPDATE portfolio.skill_categories AS t
  SET description = 'Node.js, PostgreSQL, Supabase Auth, RLS, Realtime, Storage, and API integrations.'
  WHERE t.title = 'Backend & Data'
    AND md5(jsonb_build_object('description', t.description)::text) = 'da6d080c02d1141218867d2a4680276b';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: skill_categories operation 14'; END IF;
  UPDATE portfolio.skills AS t
  SET name = 'Java (HighRadius training)',
      evidence = 'Historical HighRadius engineering training, alongside Spring, Hibernate, and Kubernetes.'
  WHERE t.name = 'Java'
    AND md5(jsonb_build_object('name', t.name, 'evidence', t.evidence)::text) = '0d1625550568f1fdac874bed4e59dcbb';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: skills operation 15'; END IF;
  UPDATE portfolio.skills AS t
  SET is_visible = false
  WHERE t.name = 'Python'
    AND md5(jsonb_build_object('is_visible', t.is_visible)::text) = 'c2318aa2bf51388fd983bbcfc3299683';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: skills operation 16'; END IF;
  UPDATE portfolio.skills AS t
  SET is_visible = false
  WHERE t.name = 'Redux'
    AND md5(jsonb_build_object('is_visible', t.is_visible)::text) = 'c2318aa2bf51388fd983bbcfc3299683';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: skills operation 17'; END IF;
  UPDATE portfolio.skills AS t
  SET evidence = 'Backend development with Node.js; detailed professional API, worker, and script ownership is not specified.'
  WHERE t.name = 'Node.js'
    AND md5(jsonb_build_object('evidence', t.evidence)::text) = 'bdd6c746cb3aff15bc45c6e91df98752';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: skills operation 18'; END IF;
  UPDATE portfolio.skills AS t
  SET name = 'API integrations',
      evidence = 'Payer API integrations, ERA/EOB extraction, and Tebra API/UI charge-posting automation.'
  WHERE t.name = 'REST APIs'
    AND md5(jsonb_build_object('name', t.name, 'evidence', t.evidence)::text) = 'bc0b54cba9022825048063ae0c5e7408';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: skills operation 19'; END IF;
  UPDATE portfolio.skills AS t
  SET name = 'Vercel (personal projects)',
      evidence = 'Deployments for personal applications.'
  WHERE t.name = 'Vercel'
    AND md5(jsonb_build_object('name', t.name, 'evidence', t.evidence)::text) = '43ddab1a36b43883e59ed77609acde17';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: skills operation 20'; END IF;
  UPDATE portfolio.work AS t
  SET short_description = 'At Neuraoak, I contributed workflows, dashboards, reporting, shared components, integrations, and automation across CodeSync and Charge Capture. Insurance AR workflows and queues are one area of ownership.',
      impact = 'Observed platform volume: 2,500+ claims per month for one client, with 99.2% platform uptime. These are platform-level results.',
      year_label = 'Mar 2025 – Present',
      case_study = '{"problem": "Insurance AR workflows and queues needed faster page loads. Manual claim checks were another area for improvement through integrations. These are specific examples within my broader work across CodeSync and Charge Capture.", "solution": "As Associate Product Engineer at Neuraoak, I contributed workflows, dashboards, KPIs, productivity and quality reports, shared components, integrations, and automation across CodeSync and Charge Capture. I owned Insurance AR workflows and queues and built charge-posting automation.", "architecture": "The work uses React, Next.js, TypeScript, and Supabase. Insurance AR page-load improvements included selective field fetching, TTL caching, queue optimization, and warm/cold-start handling. Payer APIs and ERA/EOB extraction support claim checks. Tebra charge posting combines API and UI automation.", "decisions": [{"title": "Page-load optimization", "detail": "Selective field fetching, TTL caching, queue optimization, and warm/cold-start handling contributed to the Insurance AR load-time improvement."}, {"title": "Claim-check integrations", "detail": "Payer API integrations and ERA/EOB extraction reduced manual claim checks."}], "security": "I implemented Supabase RLS-based tenant isolation across development, staging, and production environments. This public account describes the work at a category level.", "tradeoffs": "The page-load result describes lower elapsed time. Several changes contributed, and this account does not rank their individual effects. Platform volume and uptime describe the platform rather than my personal output. Employer implementation details remain private.", "outcome": "- Insurance AR page-load time: approximately 15 seconds → 2 seconds, approximately 87% lower elapsed time.\n- Manual claim checks: reduced by 70% through payer API integrations and ERA/EOB extraction.\n- Feature-development time: reduced by 30% through shared-component consolidation.\n- Observed platform volume: 2,500+ claims per month for one client. This is platform volume, not individual output or a load-tested capacity.\n- Platform uptime: 99.2%. This is a platform-level result, not an SLA or a claim of sole responsibility.", "next_improvement": "I would add a non-confidential explanation of measurement conditions and comparison limits in a future revision, subject to permission to share those details."}'::jsonb
  WHERE t.slug = 'codesync'
    AND md5(jsonb_build_object('short_description', t.short_description, 'impact', t.impact, 'year_label', t.year_label, 'case_study', t.case_study)::text) = '79221400ae47a686638f4e69be297720';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: work operation 21'; END IF;
  UPDATE portfolio.work AS t
  SET year_label = 'Apr 2024',
      eyebrow = 'Personal portfolio',
      short_description = 'The site connecting my professional work and personal projects, built with Next.js and a Supabase-backed CMS.',
      contribution = 'Built the portfolio and connected it to the private Admin CMS.',
      case_study = '{"outcome": "The live site is the same contract Admin edits. Work details fail closed without a published study. Home shows CodeSync, this publishing system, Studio, and Admin. Auth stays in the Work archive. The walkable demo is the CMS note, not another dashboard.", "problem": "A personal site that lives in the repo is always a week behind the work. I needed a public product that founders and engineers can read without a deploy for every sentence, and without a second copy of the same facts in TypeScript.\n\nThe trap is a brochure: screenshots, a résumé dump, and no evidence. The other trap is a CMS that the public app cannot trust—so the site falls back to hardcoded pages and the two stories diverge. Portfolio had to be the live narrative of what I build, with Work as the proof, not a gallery.", "security": "Public selects are column-limited. Administrative writes never run in this app. Contact submissions are validated and throttled; I do not persist raw network identifiers as a lead database. Analytics on the public site are aggregate Cloudflare signals, not visitor dossiers.", "solution": "I built jayantgoyal.com as a Next.js editorial product that reads only from the `portfolio` schema. There is no static fallback catalog. If a Work row is not visible, or a case study is not published, the detail route is a 404.\n\n**Read path.** Server Components load typed public columns through `@jayantgoyal/portfolio-contracts`. The loader maps CMS rows into the editorial view model and caches them under the `portfolio-content` tag with a one-minute ISR window. Person name is not CMS-editable; shared identity supplies `Jayant Goyal` so Admin cannot rebrand the public person.\n\n**Write path.** Admin owns mutations. Portfolio never creates a service-role client. Contact mail, résumé PDF, GitHub stats, and aggregate analytics stay on the server. Request admission lives in `src/proxy.ts`.\n\n**Proof.** A case study is a structured JSON document—problem, solution, architecture (including Mermaid), decisions, security, tradeoffs, outcome—not a markdown file in git. The public renderer and the Admin form share that shape.\n\n**Walk it.** This is already a public note, not a second product: [how a record moves from Admin edit to the public page](/writing/portfolio-cms-with-one-source-of-truth), and [why the family is four apps with one data model](/writing/from-one-nextjs-app-to-four-product-surfaces).", "decisions": [{"title": "I refused a second copy of the work", "detail": "If the public page can render without the CMS row, the CMS is decoration. I made published case studies the only way a Work detail exists, and I keep visibility and publication as explicit columns."}, {"title": "I kept privileged keys out of Portfolio", "detail": "Portfolio and Auth use the anonymous key and RLS. Service-role work belongs in Admin after a live capability check. That is slower to operate and the reason a public deploy cannot silently become a CMS."}, {"title": "I split editorial UI from the product shell", "detail": "Studio, Admin, and Auth share an application chrome. Portfolio does not. Recruiters should not feel like they logged into a console. Identity and URLs still come from packages so hosts do not drift."}, {"title": "I show four systems on home, not every experiment", "detail": "CodeSync, this site, Studio, and Admin share the home grid. Auth and Studio''s internal tools stay in the catalog or the Work archive so a formatter does not compete with a production RCM loop."}], "tradeoffs": "A CMS-backed site has cache and schema cost a static export does not. ISR can show a minute of stale copy after an Admin save. I accept that over dual-maintaining markdown and SQL. Four featured cards can look like a product list; I keep each one a full study so the grid is range, not filler.", "architecture": "The public site is an editorial shell, not the Studio/Admin application chrome. Shared packages stop at identity, URLs, SEO helpers, and contracts. Content ownership stays in Postgres.\n\n```mermaid\nflowchart TB\n  Visitor --> Pages[Portfolio web]\n  Pages --> Loader[Editorial loader]\n  Loader --> Contracts[portfolio-contracts]\n  Contracts --> CMS[(portfolio schema)]\n  Admin[Admin web] --> IAM[IAM capabilities]\n  IAM --> CMS\n  Admin --> Assets[portfolio-assets]\n  Admin --> Tag[Revalidate portfolio-content]\n  Pages --> Contact[Validated contact]\n  Pages --> Resume[Resume PDF]\n  Pages --> Analytics[Aggregate Cloudflare]\n```\n", "next_improvement": "I would add preview and a field-level diff in Admin before publication so a case-study save is reviewable, then keep the public cache tag. I will not add a fifth featured card to fill space."}'::jsonb
  WHERE t.slug = 'portfolio'
    AND md5(jsonb_build_object('year_label', t.year_label, 'eyebrow', t.eyebrow, 'short_description', t.short_description, 'contribution', t.contribution, 'case_study', t.case_study)::text) = '7ca68e20d8dcb34326b22a297cc38fca';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: work operation 22'; END IF;
  UPDATE portfolio.work AS t
  SET year_label = 'Jun 2024',
      eyebrow = 'Personal project · Multi-product suite',
      short_description = 'A personal suite covering files, tools, games, and workspaces, with Supabase Auth and RLS for authentication and data-access controls.',
      contribution = 'Built the suite and integrated Supabase Auth and RLS.'
  WHERE t.slug = 'studio'
    AND md5(jsonb_build_object('year_label', t.year_label, 'eyebrow', t.eyebrow, 'short_description', t.short_description, 'contribution', t.contribution)::text) = '8428be8e13a43e6324f2ae29294354e1';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: work operation 23'; END IF;
  UPDATE portfolio.work AS t
  SET year_label = 'Sep 2024',
      eyebrow = 'Personal project · Private CMS',
      short_description = 'A private CMS for portfolio content, roles, and publishing, with Supabase RLS and validation.',
      contribution = 'Built the private CMS and integrated access controls and validation.',
      case_study = '{"outcome": "Portfolio content and publishing can be managed through the private CMS. Source code and public screenshots provide an artifact of the personal project.", "problem": "If I have to ship a pull request to fix a typo, the public site will rot. If Admin is just hidden buttons, anyone with a cookie becomes an editor. I needed a private operations app that writes the same Work and Writing contracts Portfolio reads, and that re-checks who I am on every privileged call.", "security": "The app is private. MFA step-up applies when a factor exists. Service-role and Vercel tokens never ship to the browser. Public Portfolio queries never receive unpublished rows or privileged credentials.", "solution": "I built Admin as a private Next.js CMS for portfolio content, roles, and publishing. Supabase RLS and validation support access-controlled content administration. Portfolio and Admin use shared content contracts.", "decisions": [{"title": "Shared content contracts", "detail": "The editor and public portfolio use the same data and validation contracts."}, {"title": "Access-controlled editing", "detail": "Supabase RLS and validation support access-controlled content administration."}], "tradeoffs": "A second application to deploy, plus IAM ceremony on every write. Scripts against the database are faster for me and invisible to an audit. I still want the form, the contract, and the revalidation on the path a future editor would use.", "architecture": "Admin provides the editing interface for the same Supabase-backed content that Portfolio reads. Validation and authorization guard publishing and access changes.", "next_improvement": "Preview and revision history before a Work save goes live. Until then, publication remains an explicit flag, not an autosave side effect."}'::jsonb
  WHERE t.slug = 'admin'
    AND md5(jsonb_build_object('year_label', t.year_label, 'eyebrow', t.eyebrow, 'short_description', t.short_description, 'contribution', t.contribution, 'case_study', t.case_study)::text) = '8295d5996dcc1fcf5a62d84b6b403fbf';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: work operation 24'; END IF;
  UPDATE portfolio.work AS t
  SET year_label = 'Jan 2025',
      eyebrow = 'Personal project · Account security',
      short_description = 'OAuth sign-in, multi-factor authentication, account recovery, and session management through Supabase Auth and Supabase SSR.',
      contribution = 'Integrated Supabase-provided authentication features and implemented SSR session management.',
      name = 'Auth Platform'
  WHERE t.slug = 'auth'
    AND md5(jsonb_build_object('year_label', t.year_label, 'eyebrow', t.eyebrow, 'short_description', t.short_description, 'contribution', t.contribution, 'name', t.name)::text) = '9f118dedc00929f3916dd6e0cdb4ee7a';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: work operation 25'; END IF;
  UPDATE portfolio.writing_posts AS t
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
  WHERE t.slug = 'why-i-keep-building'
    AND md5(jsonb_build_object('content', t.content)::text) = 'a76e8e800b1cb3d99ef4f7328455f8fc';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: writing_posts operation 26'; END IF;
END;
$portfolio_information$;
COMMIT;
