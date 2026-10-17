-- Keep the public hero summary accurate without a fixed experience counter.
BEGIN;
DO $hero_summary$
DECLARE changed integer;
BEGIN
  UPDATE portfolio.hero
  SET blurb = 'Software engineer building full-stack applications, reporting, and automation with React, Next.js, and TypeScript. At Neuraoak, I contribute workflows, dashboards, integrations, and shared components across CodeSync and Charge Capture.'
  WHERE github_username = 'goyal1510'
    AND blurb = 'Software engineer with 1.5+ years of production experience building full-stack applications, reporting, and automation with React, Next.js, and TypeScript. At Neuraoak, I contribute workflows, dashboards, integrations, and shared components across CodeSync and Charge Capture.';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN
    RAISE EXCEPTION 'Hero summary changed or record missing; review before retrying';
  END IF;
END;
$hero_summary$;
COMMIT;
