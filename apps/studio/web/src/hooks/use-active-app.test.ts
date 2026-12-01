import { expect, it } from "vitest";
import { resolveActiveApp } from "./use-active-app";
it.each([
  "/spreadsheet",
  "/spreadsheet/new",
  "/spreadsheet/11111111-1111-4111-8111-111111111111",
])("selects Spreadsheets for %s", (pathname) => {
  expect(resolveActiveApp(pathname, [], "studio-home")).toEqual({
    activeAppId: "spreadsheet",
    activeNavId: undefined,
  });
});
it("does not highlight spreadsheets for a similarly named route", () => {
  expect(
    resolveActiveApp("/spreadsheet-lab", [], "studio-home").activeAppId,
  ).toBe("studio-home");
});
