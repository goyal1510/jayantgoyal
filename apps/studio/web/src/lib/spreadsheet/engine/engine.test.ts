import { afterEach, describe, expect, it } from "vitest";
import { createHeadlessSpreadsheet } from "./headless";
import type { SpreadsheetEngine } from "./adapter";
import { loadSpreadsheetSample } from "../sample";

let engine: SpreadsheetEngine | undefined;
afterEach(() => engine?.dispose());

describe("Univer engine integration", () => {
  it("calculates the requested external workbook example and applies source changes", async () => {
    engine = createHeadlessSpreadsheet();
    loadSpreadsheetSample(engine);
    await engine.recalculateWorkbook();
    const result = {
      workbookId: "sample-dashboard",
      sheetName: "Summary",
      address: "B2",
    };
    expect(engine.getCellValue(result)).toBe(6000);
    engine.setCellValue(
      { workbookId: "sample-sales", sheetName: "January", address: "B4" },
      4000,
    );
    await engine.recalculateWorkbook();
    expect(engine.getCellValue(result)).toBe(7000);
  });

  it("saves and reloads multiple worksheets and formulas without using a server", async () => {
    engine = createHeadlessSpreadsheet();
    loadSpreadsheetSample(engine);
    const sales = engine.saveWorkbook("sample-sales");
    const dashboard = engine.saveWorkbook("sample-dashboard");
    engine.unloadWorkbook("sample-dashboard");
    engine.unloadWorkbook("sample-sales");
    engine.loadWorkbook(sales);
    engine.loadWorkbook(dashboard);
    await engine.recalculateWorkbook();
    expect(
      engine.getCellValue({
        workbookId: "sample-dashboard",
        sheetName: "Summary",
        address: "B2",
      }),
    ).toBe(6000);
    expect(
      engine.getCellValue({
        workbookId: "sample-dashboard",
        sheetName: "Notes",
        address: "A1",
      }),
    ).toBe("Local evaluation data only.");
  });

  it.each([
    ["exact VLOOKUP", "=VLOOKUP(2000,January!B2:B4,1,FALSE)", 2000],
    ["approximate VLOOKUP", "=VLOOKUP(2500,January!B2:B4,1,TRUE)", 2000],
    ["missing VLOOKUP", "=VLOOKUP(99,January!B2:B4,1,FALSE)", "#N/A"],
    ["INDEX/MATCH", "=INDEX(January!B2:B4,MATCH(2000,January!B2:B4,0))", 2000],
    ["division error", "=1/0", "#DIV/0!"],
    ["error propagation", "=SUM(1,1/0)", "#DIV/0!"],
    ["custom function", "=JAYANT_CUSTOM(4,5)", 9],
    ["custom input validation", '=JAYANT_CUSTOM("bad",2)', "#VALUE!"],
    ["custom error recovery", '=IFERROR(JAYANT_CUSTOM("bad",2),99)', 99],
  ])("handles %s", async (_name, formula, expected) => {
    engine = createHeadlessSpreadsheet();
    loadSpreadsheetSample(engine);
    const target = {
      workbookId: "sample-sales",
      sheetName: "January",
      address: "D1",
    };
    engine.setCellValue(target, formula);
    await engine.recalculateWorkbook();
    expect(engine.getCellValue(target)).toBe(expected);
  });

  it("clears cell contents and invalidates formula dependencies", async () => {
    engine = createHeadlessSpreadsheet();
    loadSpreadsheetSample(engine);
    engine.setCellValue(
      { workbookId: "sample-sales", sheetName: "January", address: "B4" },
      null,
    );
    await engine.recalculateWorkbook();
    expect(
      engine.getCellValue({
        workbookId: "sample-dashboard",
        sheetName: "Summary",
        address: "B2",
      }),
    ).toBe(3000);
  });

  it.todo(
    "surfaces circular-reference diagnostics when the core engine retains cached values",
  );
});
