import { afterEach, describe, expect, it, vi } from "vitest";
import { calendarDateValue, parseCalendarDate } from "./calendar-value";

afterEach(() => vi.unstubAllEnvs());

describe("calendar date values", () => {
  it.each(["UTC", "Asia/Kolkata", "America/Los_Angeles", "Pacific/Kiritimati"])(
    "preserves selected calendar days in %s",
    (zone) => {
      vi.stubEnv("TZ", zone);
      for (const value of [
        "2024-02-29",
        "2026-03-08",
        "2026-11-01",
        "0001-01-01",
      ]) {
        const parsed = parseCalendarDate(value);
        expect(parsed, value).toBeDefined();
        expect(calendarDateValue(parsed!)).toBe(value);
      }
    },
  );

  it.each([
    "",
    "2025-02-29",
    "2026-02-31",
    "2026-13-01",
    "2026-00-01",
    "2026-01-00",
    "2026-1-1",
    "2026-10-17T00:00:00Z",
  ])("rejects invalid or non-date-only input %s", (value) => {
    expect(parseCalendarDate(value)).toBeUndefined();
  });
});
