import { expect, it } from "vitest";
import { dueFields, formatDue, validTimeZone } from "./due";
import { workspacePreferences } from "@/lib/workspaces/preferences";
it("keeps deadlines optional and date-only deadlines free of a clock or zone", () => {
  expect(dueFields({})).toEqual({ date: null, time: null, timeZone: null });
  expect(dueFields({ due_date: "2028-02-29" })).toEqual({
    date: "2028-02-29",
    time: null,
    timeZone: null,
  });
  expect(
    dueFields({
      due_date: "2026-10-20",
      due_time: "00:00",
      due_timezone: "Asia/Kolkata",
    }),
  ).toEqual({ date: "2026-10-20", time: "00:00", timeZone: "Asia/Kolkata" });
});
it("rejects impossible dates, times without dates and invalid zones", () => {
  for (const fields of [
    { due_date: "2026-02-29" },
    { due_date: "2026-13-01" },
    { due_date: false },
    { due_date: 42 },
    { due_date: "0000-01-01" },
    { due_time: "12:00" },
    { due_date: "2026-10-20", due_time: "24:00", due_timezone: "UTC" },
    { due_date: "2026-10-20", due_time: "09:30", due_timezone: "Mars/Time" },
  ])
    expect(() => dueFields(fields)).toThrow();
});
it("displays the saved calendar date and wall-clock time without device-zone shifts", () => {
  expect(formatDue("2026-10-20", null, null)).toBe("20 Oct 2026");
  expect(formatDue("2026-10-20", "09:30:00", "Asia/Kolkata")).toBe(
    "20 Oct 2026 · 09:30 (Asia/Kolkata)",
  );
});
it("stores only supported scratchpad preferences and removes group-view fields", () => {
  expect(
    workspacePreferences("scratchpad", {
      view: "board",
      group_by: "group",
      time_zone: "UTC",
    }),
  ).toEqual({ view: "board", time_zone: "UTC", selected_board: null });
  expect(() => validTimeZone("not a zone")).toThrow();
});
