-- Correct company identity and product names in canonical Portfolio CMS content.
-- Preserve the existing codesync slug, incoming links, and asset URLs.
-- Match the edited fields before writing so concurrent editorial changes abort safely.
DO $naming$
DECLARE changed integer;
BEGIN
  UPDATE portfolio.about
  SET story = ARRAY['Before my first engineering role, I worked with a nonprofit team on field campaigns and spoke with families directly. That experience taught me to ask what happens beyond the immediate request.', 'Personal projects gave me a place to connect interfaces, databases, authentication and deployment. An eight-month Internshala Full Stack Development program strengthened that foundation.', 'Today, I apply that perspective at Neuraoak Technologies Private Limited, the same business as US-registered CodeSync Health, Inc., working across CodeSync RCM and CodeSync Capture. The timeline below covers each role and its results; the case studies explain the engineering decisions behind the work.']::text[]
  WHERE id = '302c0367-c9cc-4bf0-b4b3-c89bb32793bb'
    AND story IS NOT DISTINCT FROM ARRAY['Before my first engineering role, I worked with a nonprofit team on field campaigns and spoke with families directly. That experience taught me to ask what happens beyond the immediate request.', 'Personal projects gave me a place to connect interfaces, databases, authentication and deployment. An eight-month Internshala Full Stack Development program strengthened that foundation.', 'Today, I apply that perspective at Neuraoak. The timeline below covers each role and its results; the case studies explain the engineering decisions behind the work.']::text[];
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN
    RAISE EXCEPTION 'Expected one unchanged about record (302c0367-c9cc-4bf0-b4b3-c89bb32793bb); got %', changed;
  END IF;

  UPDATE portfolio.experience
  SET company = 'Neuraoak Technologies Private Limited / CodeSync Health, Inc.',
      summary = 'Working across CodeSync RCM and CodeSync Capture: product workflows, dashboards, KPIs, productivity and quality reports, shared components, integrations, and automation. Neuraoak Technologies Private Limited and US-registered CodeSync Health, Inc. are the same business.'
  WHERE id = 'c25f3b5d-3011-4e07-9881-af6e8b927e86'
    AND company IS NOT DISTINCT FROM 'Neuraoak Technologies Private Limited'
    AND summary IS NOT DISTINCT FROM 'Contributed across CodeSync and Charge Capture: product workflows, dashboards, KPIs, productivity and quality reports, shared components, integrations, and automation.';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN
    RAISE EXCEPTION 'Expected one unchanged experience record (c25f3b5d-3011-4e07-9881-af6e8b927e86); got %', changed;
  END IF;

  UPDATE portfolio.work
  SET case_study = jsonb_set(case_study, '{decisions,3,detail}', to_jsonb('CodeSync RCM and CodeSync Capture, this site, Studio, and Admin share the home grid. Auth and Studio''s internal tools stay in the catalog or the Work archive so a formatter does not compete with a production RCM loop.'::text), false)
  WHERE id = '019f9ac9-6321-7397-9a4b-05ca0be33f73'
    AND case_study #>> '{decisions,3,detail}' IS NOT DISTINCT FROM 'CodeSync, this site, Studio, and Admin share the home grid. Auth and Studio''s internal tools stay in the catalog or the Work archive so a formatter does not compete with a production RCM loop.';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN
    RAISE EXCEPTION 'Expected one unchanged work record (019f9ac9-6321-7397-9a4b-05ca0be33f73); got %', changed;
  END IF;

  UPDATE portfolio.work
  SET name = 'CodeSync RCM & CodeSync Capture',
      eyebrow = 'Production healthcare products',
      short_description = 'Work across CodeSync RCM and CodeSync Capture at Neuraoak / CodeSync Health, Inc., including Insurance AR queues, claim-check integrations, and charge-posting automation.',
      image_alt = 'CodeSync Health, Inc. marketing homepage introducing its healthcare revenue cycle management business.',
      case_study = jsonb_set(jsonb_set(case_study, '{problem}', to_jsonb('Insurance AR workflows and queues needed faster page loads. Manual claim checks were another area for improvement through integrations. These are specific examples within my broader work across CodeSync RCM and CodeSync Capture.'::text), false), '{solution}', to_jsonb('As an Associate Product Engineer at Neuraoak Technologies Private Limited, the same business as US-registered CodeSync Health, Inc., I work across CodeSync RCM and CodeSync Capture. I owned Insurance AR workflows and queues and built charge-posting automation. The work addressed two concrete bottlenecks: slow access to claim information and repetitive checks before a claim could move forward. The architecture and decisions below describe the changes; the outcome separates measured improvements from platform-level results.'::text), false)
  WHERE id = '01a0af07-e34b-728e-aeb3-65e188de2941'
    AND name IS NOT DISTINCT FROM 'CodeSync'
    AND eyebrow IS NOT DISTINCT FROM 'Production RCM platform'
    AND short_description IS NOT DISTINCT FROM 'Insurance AR queues, claim-check integrations and charge-posting automation for operational teams at Neuraoak.'
    AND image_alt IS NOT DISTINCT FROM 'CodeSync marketing homepage: AI-native RCM ops platform for eligibility, prior auth, coding, submission, and payments.'
    AND case_study #>> '{problem}' IS NOT DISTINCT FROM 'Insurance AR workflows and queues needed faster page loads. Manual claim checks were another area for improvement through integrations. These are specific examples within my broader work across CodeSync and Charge Capture.'
    AND case_study #>> '{solution}' IS NOT DISTINCT FROM 'I owned Insurance AR workflows and queues and built charge-posting automation. The work addressed two concrete bottlenecks: slow access to claim information and repetitive checks before a claim could move forward. The architecture and decisions below describe the changes; the outcome separates measured improvements from platform-level results.';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN
    RAISE EXCEPTION 'Expected one unchanged work record (01a0af07-e34b-728e-aeb3-65e188de2941); got %', changed;
  END IF;

END;
$naming$;
