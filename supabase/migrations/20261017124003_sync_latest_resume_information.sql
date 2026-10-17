-- Sync CMS information to the latest owner-supplied resume.
-- Preserve frontend code, layout, assets, links, and existing professional claims.
-- Compare previous values so concurrent CMS edits abort the transaction.
BEGIN;
DO $resume_sync$
DECLARE changed integer;
BEGIN
  UPDATE portfolio.hero AS t
  SET blurb = 'Software engineer with 1.5+ years of production experience building full-stack applications, reporting, and automation with React, Next.js, and TypeScript. At Neuraoak, I contribute workflows, dashboards, integrations, and shared components across CodeSync and Charge Capture.'
  WHERE t.github_username IS NOT DISTINCT FROM 'goyal1510'
    AND t.blurb IS NOT DISTINCT FROM 'Software engineer contributing workflows, dashboards, reporting, integrations, and automation across CodeSync and Charge Capture at Neuraoak. My work spans React and Next.js interfaces, data access, and shared components.';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: hero operation 0'; END IF;
  UPDATE portfolio.about AS t
  SET story = ARRAY['At Neuraoak, I contribute across CodeSync and Charge Capture as an Associate Product Engineer. Insurance AR workflows and queues are one area I own, alongside charge-posting automation.', 'From Dec 2023 to Mar 2025, I worked as an Independent Full-Stack Developer on personal projects while awaiting onboarding for a campus offer. I completed an intensive eight-month Internshala Full Stack Development certification, issued May 2025, covering React, Node.js, Express, MongoDB, and Data Structures. Studio, Admin, and Auth Platform applied Supabase authentication, RLS, and SSR sessions in production-style projects.']::text[]
  WHERE t.story IS NOT DISTINCT FROM ARRAY['At Neuraoak, I contribute across CodeSync and Charge Capture as an Associate Product Engineer. Insurance AR workflows and queues are one area I own, alongside charge-posting automation.', 'Dec 2023 – Mar 2025: full-stack upskilling and personal projects, including Internshala Full Stack Development training from Jul 2024. Studio, Admin, and Auth Platform are personal projects in the same monorepo as this portfolio.']::text[];
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: about operation 1'; END IF;
  UPDATE portfolio.work AS t
  SET year_label = 'Jan 2025 – Mar 2025'
  WHERE t.slug IS NOT DISTINCT FROM 'studio'
    AND t.year_label IS NOT DISTINCT FROM 'Jun 2024';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: work operation 2'; END IF;
  UPDATE portfolio.work AS t
  SET year_label = 'Nov 2024 – Jan 2025'
  WHERE t.slug IS NOT DISTINCT FROM 'admin'
    AND t.year_label IS NOT DISTINCT FROM 'Sep 2024';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: work operation 3'; END IF;
  UPDATE portfolio.work AS t
  SET year_label = 'Sep 2024 – Nov 2024'
  WHERE t.slug IS NOT DISTINCT FROM 'auth'
    AND t.year_label IS NOT DISTINCT FROM 'Jan 2025';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: work operation 4'; END IF;
  UPDATE portfolio.section_content AS t
  SET description = 'Professional engineering at Neuraoak, independent full-stack development and personal projects, and a six-month engineering training program at HighRadius.'
  WHERE t.section_key IS NOT DISTINCT FROM 'experience'
    AND t.description IS NOT DISTINCT FROM 'Professional engineering at Neuraoak and a six-month engineering training program at HighRadius.';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: section_content operation 5'; END IF;
  UPDATE portfolio.skill_categories AS t
  SET description = 'Google Cloud (GCP), Git, CI/CD (GitHub Actions), Turborepo, and Vitest. Vercel for personal projects; Docker for local Supabase environments and migrations.'
  WHERE t.title IS NOT DISTINCT FROM 'Tooling & Delivery'
    AND t.description IS NOT DISTINCT FROM 'Google Cloud (GCP), Git, CI/CD, Turborepo, and Vitest. Vercel for personal projects; Docker for local Supabase environments and migrations.';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: skill_categories operation 6'; END IF;
  UPDATE portfolio.skill_categories AS t
  SET description = 'Node.js, PostgreSQL, Supabase Auth, RLS, Realtime, Storage, API integrations, and REST APIs.'
  WHERE t.title IS NOT DISTINCT FROM 'Backend & Data'
    AND t.description IS NOT DISTINCT FROM 'Node.js, PostgreSQL, Supabase Auth, RLS, Realtime, Storage, and API integrations.';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: skill_categories operation 7'; END IF;
  UPDATE portfolio.experience AS t
  SET sort_order = 2
  WHERE t.id IS NOT DISTINCT FROM '94417b8c-23f5-43d0-a298-8b7684f7e2a3'
    AND t.sort_order IS NOT DISTINCT FROM 1;
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Content changed or record missing: experience operation 8'; END IF;
  INSERT INTO portfolio.experience (company, role, period, location, summary, bullets, sort_order, is_visible)
  SELECT 'Personal projects and training', 'Independent Full-Stack Developer', 'Dec 2023 – Mar 2025', NULL, 'Built three production-style, Supabase-backed personal projects while awaiting onboarding for a campus offer.', ARRAY['Completed an intensive eight-month Full Stack Development certification at Internshala, issued May 2025, covering React, Node.js, Express, MongoDB, and Data Structures.', 'Built Studio, Admin, and Auth Platform to apply authentication, row-level security (RLS), and SSR sessions in practical environments.']::text[], 1, true
  WHERE NOT EXISTS (SELECT 1 FROM portfolio.experience WHERE role = 'Independent Full-Stack Developer' OR period = 'Dec 2023 – Mar 2025');
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Independent development entry already exists; review before retrying'; END IF;
END;
$resume_sync$;
COMMIT;
