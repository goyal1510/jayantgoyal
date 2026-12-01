import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createHeadlessSpreadsheet } from "../engine/headless";
import type { SpreadsheetEngine } from "../engine/adapter";
import { FORMULA_CASES } from "./formula-cases";

let engine: SpreadsheetEngine;
beforeAll(async () => {
  engine = createHeadlessSpreadsheet();
  engine.createWorkbook({
    id: "formula-fixtures",
    name: "Formula Fixtures",
    sheets: [
      {
        id: "data",
        name: "Data",
        values: [
          [1, 10, "alpha"],
          [2, 20, "beta"],
          [3, 30, "alpha"],
        ],
      },
      ...FORMULA_CASES.map(({ name }) => ({ id: name, name })),
    ],
  });
  for (const test of FORMULA_CASES)
    engine.setCellValue(
      {
        workbookId: "formula-fixtures",
        sheetName: test.name,
        address: "A1",
      },
      test.formula,
    );
  await engine.recalculateWorkbook();
}, 20_000);
afterAll(() => engine?.dispose());

describe("pinned Univer formula compatibility", () => {
  it.each(FORMULA_CASES)("$name produces the expected result", (test) => {
    const reference = {
      workbookId: "formula-fixtures",
      sheetName: test.name,
      address: test.range ?? "A1",
    };
    const actual = test.range
      ? engine.getRangeValues(reference)
      : engine.getCellValue(reference);
    if (test.tolerance)
      expect(Math.abs(Number(actual) - Number(test.expected))).toBeLessThan(
        test.tolerance,
      );
    else expect(actual).toEqual(test.expected);
  });
});
