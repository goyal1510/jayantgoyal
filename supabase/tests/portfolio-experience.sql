-- Run only against a disposable local database with the canonical schema and
-- experience migration loaded. No hosted test records are necessary.
BEGIN;
TRUNCATE portfolio.experience;

DO $$
BEGIN
  ASSERT (SELECT total_months = 0 FROM portfolio.experience_total()), 'Empty career must be zero';

  INSERT INTO portfolio.experience (company, role, start_date, end_date, count_in_experience)
  VALUES ('Excluded training', 'Student', '2020-01-01', '2020-12-31', false);
  ASSERT (SELECT total_months = 0 FROM portfolio.experience_total()), 'Excluded work must not count';

  INSERT INTO portfolio.experience (company, role, start_date, end_date, count_in_experience)
  VALUES ('First role', 'Engineer', '2020-01-01', '2020-06-30', true),
    ('Overlapping role', 'Engineer', '2020-06-01', '2020-12-31', true);
  ASSERT (SELECT total_months = 12 FROM portfolio.experience_total()), 'Overlap must count once, including leap day';

  DELETE FROM portfolio.experience WHERE count_in_experience;
  INSERT INTO portfolio.experience (company, role, start_date, end_date, count_in_experience)
  VALUES ('Before gap', 'Engineer', '2020-01-01', '2020-01-31', true),
    ('After gap', 'Engineer', '2020-03-01', '2020-03-31', true);
  ASSERT (SELECT total_months = 2 FROM portfolio.experience_total()), 'The gap must not count';

  DELETE FROM portfolio.experience WHERE count_in_experience;
  INSERT INTO portfolio.experience (company, role, start_date, end_date, count_in_experience)
  VALUES ('Adjacent first', 'Engineer', '2020-01-01', '2020-01-31', true),
    ('Adjacent second', 'Engineer', '2020-02-01', '2020-02-29', true);
  ASSERT (SELECT total_months = 2 FROM portfolio.experience_total()), 'Adjacent roles must not lose a day';

  DELETE FROM portfolio.experience WHERE count_in_experience;
  INSERT INTO portfolio.experience (company, role, start_date, count_in_experience)
  VALUES ('Future role', 'Engineer', (now() AT TIME ZONE 'UTC')::date + 100, true);
  ASSERT (SELECT total_months = 0 FROM portfolio.experience_total()), 'Future work must not count yet';

  INSERT INTO portfolio.experience (company, role, start_date, is_visible, count_in_experience)
  VALUES ('Hidden current role', 'Engineer', ((now() AT TIME ZONE 'UTC')::date - interval '1 year')::date, false, true);
  ASSERT (SELECT total_months = 12 FROM portfolio.experience_total()), 'An ongoing counted role must accrue independently of visibility';

  BEGIN
    INSERT INTO portfolio.experience (company, role, period, count_in_experience)
    VALUES ('Invalid', 'Engineer', 'Unknown', true);
    RAISE EXCEPTION 'A counted role without a start date was accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO portfolio.experience (company, role, start_date, end_date)
    VALUES ('Invalid', 'Engineer', '2025-03-03', '2025-03-02');
    RAISE EXCEPTION 'An end date before the start date was accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO portfolio.experience (company, role, start_date)
    VALUES ('Invalid', 'Engineer', 'infinity');
    RAISE EXCEPTION 'An infinite date was accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END;
$$;

SET LOCAL ROLE anon;
DO $$
BEGIN
  ASSERT (SELECT total_months = 12 FROM portfolio.experience_total()), 'Public aggregate must include counted hidden roles';
  ASSERT NOT EXISTS (SELECT 1 FROM portfolio.experience WHERE NOT is_visible), 'Public readers must not see hidden role records';
  ASSERT has_function_privilege('anon', 'portfolio.experience_total()', 'EXECUTE'), 'Public aggregate must be callable';
END;
$$;
RESET ROLE;
ROLLBACK;
