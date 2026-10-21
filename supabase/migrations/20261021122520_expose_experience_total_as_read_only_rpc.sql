-- Publish only the combined duration, rather than a privileged row view.
-- This intentionally public, read-only aggregate includes counted hidden roles;
-- fixed search_path, no input parameters and a single integer output bound it.
DROP VIEW portfolio.experience_total;

CREATE FUNCTION portfolio.experience_total()
RETURNS TABLE (total_months integer)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $$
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
  extract(year FROM age((first_day + days)::timestamp, first_day::timestamp))::integer * 12 +
  extract(month FROM age((first_day + days)::timestamp, first_day::timestamp))::integer,
  0
) AS total_months
FROM elapsed;
$$;

ALTER FUNCTION portfolio.experience_total() OWNER TO postgres;
REVOKE ALL ON FUNCTION portfolio.experience_total() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION portfolio.experience_total() TO anon, authenticated, service_role;
COMMENT ON FUNCTION portfolio.experience_total() IS
  'Intentional public read-only career duration aggregate. Includes count_in_experience intervals independently of timeline visibility, merges overlaps, excludes gaps/future days, includes closed end dates and accrues ongoing work through UTC today. Converts accumulated days to completed calendar months from the first included start. Returns only total_months and never hidden records. No caller authorization is required for this public aggregate; underlying records retain their own RLS.';
NOTIFY pgrst, 'reload schema';
