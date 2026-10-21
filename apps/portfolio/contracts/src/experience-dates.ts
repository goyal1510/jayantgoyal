/** Validate a finite ISO calendar date without accepting JavaScript date rollover. */
export function isExperienceDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false;
  const date = new Date(`${value}T00:00:00Z`);
  return (
    Number.isFinite(date.getTime()) &&
    date.getUTCFullYear() >= 1 &&
    date.toISOString().slice(0, 10) === value
  );
}

/** Structured dates own current periods; undated historical entries retain their label. */
export function formatExperiencePeriod(entry: {
  start_date: string | null;
  end_date: string | null;
  period: string;
}): string {
  if (!entry.start_date) return entry.period;
  const formatter = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  const start = formatter.format(new Date(`${entry.start_date}T00:00:00Z`));
  const end = entry.end_date
    ? formatter.format(new Date(`${entry.end_date}T00:00:00Z`))
    : "Present";
  return `${start} — ${end}`;
}

/** Format completed months returned by the canonical, gap-aware database aggregate. */
export function formatExperienceTotal(totalMonths: number): string {
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  return (
    [
      years ? `${years} ${years === 1 ? "year" : "years"}` : "",
      months ? `${months} ${months === 1 ? "month" : "months"}` : "",
    ]
      .filter(Boolean)
      .join(" ") || "Less than a month"
  );
}
