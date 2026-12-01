import { describe, expect, it } from "vitest";
import { createHeadlessSpreadsheet } from "./engine/headless";
import { loadSpreadsheetSample } from "./sample";
import { parseSpreadsheetDocument } from "./document";

function sample() {
  const engine = createHeadlessSpreadsheet();
  try {
    loadSpreadsheetSample(engine);
    return {
      format: "studio-spreadsheet",
      version: 1,
      activeWorkbookId: "sample-dashboard",
      workbooks: engine
        .listWorkbooks()
        .map(({ id }) => engine.saveWorkbook(id)),
    };
  } finally {
    engine.dispose();
  }
}
describe("native cloud document contract", () => {
  it("round trips all loaded workbook snapshots", () => {
    expect(
      parseSpreadsheetDocument(JSON.parse(JSON.stringify(sample()))).workbooks,
    ).toHaveLength(2);
  });
  it("rejects duplicate identities and missing active workbooks", () => {
    const data = sample();
    expect(() =>
      parseSpreadsheetDocument({
        ...data,
        workbooks: [data.workbooks[0], data.workbooks[0]],
      }),
    ).toThrow();
    expect(() =>
      parseSpreadsheetDocument({ ...data, activeWorkbookId: "missing" }),
    ).toThrow();
  });
  it("rejects inherited worksheet keys", () => {
    const data = sample();
    const snapshot = data.workbooks[0]!.data as { sheetOrder: string[] };
    snapshot.sheetOrder = ["__proto__"];
    expect(() => parseSpreadsheetDocument(data)).toThrow();
  });
});
