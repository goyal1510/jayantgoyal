/** Validates IANA time zones on both settings and card-save boundaries. */
export function validTimeZone(value: unknown): string {
  if (typeof value !== "string" || value.length > 100 || !value.trim())
    throw new Error("Choose a valid time zone.");
  try {
    new Intl.DateTimeFormat("en", { timeZone: value }).format();
  } catch {
    throw new Error("Choose a valid time zone.");
  }
  return value;
}
/** Date-only deadlines have no clock time; timed deadlines retain their named wall-clock zone. */
export function dueFields(body: Record<string, unknown>) {
  const date =
      body.due_date === "" || body.due_date == null ? null : body.due_date,
    time = body.due_time === "" || body.due_time == null ? null : body.due_time;
  if (
    date !== null &&
    (typeof date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      date.startsWith("0000") ||
      !Number.isFinite(Date.parse(`${date}T00:00:00Z`)) ||
      new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) !== date)
  )
    throw new Error("Choose a valid due date.");
  if (
    time !== null &&
    (!date ||
      typeof time !== "string" ||
      !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time))
  )
    throw new Error("Choose a due date and a valid time.");
  return {
    date,
    time,
    timeZone: time ? validTimeZone(body.due_timezone) : null,
  };
}
/** Formats stored calendar fields without shifting a date-only deadline across time zones. */
export function formatDue(
  date: string,
  time: string | null,
  timeZone: string | null,
): string {
  const label = new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T12:00:00Z`));
  return time ? `${label} · ${time.slice(0, 5)} (${timeZone})` : label;
}
