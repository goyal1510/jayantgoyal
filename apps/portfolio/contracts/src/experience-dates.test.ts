import { describe, expect, it } from "vitest";
import {
  formatExperiencePeriod,
  formatExperienceTotal,
  isExperienceDate,
} from "./experience-dates";
import { validatePortfolioWriteInput } from "./guards";

describe("experience dates", () => {
  it("accepts real calendar dates and rejects rollover, timestamps and year zero", () => {
    for (const value of ["2025-03-03", "2024-02-29"])
      expect(isExperienceDate(value)).toBe(true);
    for (const value of [
      "2025-02-29",
      "2024-04-31",
      "0000-01-01",
      "2025-3-3",
      "infinity",
      "2025-03-03T00:00:00Z",
      null,
    ]) {
      expect(isExperienceDate(value)).toBe(false);
    }
  });

  it("uses exact dates for current records without inventing historical dates", () => {
    expect(
      formatExperiencePeriod({
        start_date: "2025-03-03",
        end_date: null,
        period: "old label",
      }),
    ).toBe("3 Mar 2025 — Present");
    expect(
      formatExperiencePeriod({
        start_date: "2025-03-03",
        end_date: "2026-10-21",
        period: "old label",
      }),
    ).toBe("3 Mar 2025 — 21 Oct 2026");
    expect(
      formatExperiencePeriod({
        start_date: null,
        end_date: null,
        period: "May–Nov 2023",
      }),
    ).toBe("May–Nov 2023");
  });

  it("formats complete years and months without decimal-year rounding", () => {
    expect(formatExperienceTotal(19)).toBe("1 year 7 months");
    expect(formatExperienceTotal(24)).toBe("2 years");
    expect(formatExperienceTotal(1)).toBe("1 month");
    expect(formatExperienceTotal(0)).toBe("Less than a month");
  });

  it("validates the editor boundary and preserves independent visibility updates", () => {
    expect(
      validatePortfolioWriteInput(
        "experience",
        {
          company: "Company",
          role: "Engineer",
          start_date: "2025-03-03",
          end_date: null,
          count_in_experience: true,
        },
        "create",
      ),
    ).toEqual([]);
    expect(
      validatePortfolioWriteInput(
        "experience",
        { is_visible: false },
        "update",
      ),
    ).toEqual([]);
    expect(
      validatePortfolioWriteInput(
        "experience",
        { count_in_experience: false },
        "update",
      ),
    ).toEqual([]);
    for (const patch of [
      { start_date: "2025-02-30" },
      { count_in_experience: "yes" },
      { count_in_experience: true, start_date: null },
      { start_date: "2025-03-03", end_date: "2025-03-02" },
    ])
      expect(
        validatePortfolioWriteInput("experience", patch, "update").length,
      ).toBeGreaterThan(0);
  });
});
