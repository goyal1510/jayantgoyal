BEGIN;

-- Update the public positioning without changing career titles or other CMS copy.
UPDATE portfolio.hero
SET role = 'Full-Stack Software Engineer',
    headline = 'Full-Stack Software Engineer'
WHERE role = 'Software Engineer'
  AND headline = 'Software Engineer';

DO $verify_title$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM portfolio.hero
    WHERE role = 'Full-Stack Software Engineer'
      AND headline = 'Full-Stack Software Engineer'
  ) OR EXISTS (
    SELECT 1 FROM portfolio.hero
    WHERE role = 'Software Engineer' OR headline = 'Software Engineer'
  ) THEN
    RAISE EXCEPTION 'Portfolio title changed unexpectedly; review the current hero before applying';
  END IF;
END;
$verify_title$;

COMMIT;
