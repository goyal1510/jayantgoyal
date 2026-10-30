import "server-only";
import { sql } from "drizzle-orm";
import { withPublicBackendDatabase } from "@jayantgoyal/web-auth/database";

/** Count merged career intervals without exposing hidden career records to public callers. */
export function readExperienceTotal() {
  return withPublicBackendDatabase(async (tx) => {
    const [row] = await tx.execute<{
      total_months: number;
    }>(sql`WITH included AS (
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
FROM elapsed`);
    return { total_months: row!.total_months };
  });
}
