import type { SpreadsheetEngine } from "./engine/adapter";
import { JAYANT_CUSTOM } from "./functions";

/** Synthetic-only workbooks; never load real user documents into the public development lab. */
export function loadSpreadsheetSample(engine: SpreadsheetEngine) {
  engine.registerCustomFunction(JAYANT_CUSTOM);
  engine.createWorkbook(
    {
      id: "sample-sales",
      name: "Sales.xlsx",
      sheets: [
        {
          id: "january",
          name: "January",
          values: [
            ["Product", "Sales"],
            ["Petrol", 1000],
            ["Diesel", 2000],
            ["Premium", 3000],
          ],
        },
      ],
    },
    false,
  );
  engine.createWorkbook({
    id: "sample-dashboard",
    name: "Dashboard.xlsx",
    sheets: [
      {
        id: "summary",
        name: "Summary",
        values: [
          ["Sales Dashboard", "Result"],
          ["January sales"],
          ["Custom function"],
          ["Try a formula in an empty cell"],
        ],
      },
      { id: "notes", name: "Notes", values: [["Local evaluation data only."]] },
    ],
  });
  engine.setCellValue(
    { workbookId: "sample-dashboard", sheetName: "Summary", address: "B2" },
    "=SUM('[Sales.xlsx]January'!B2:B4)",
  );
  engine.setCellValue(
    { workbookId: "sample-dashboard", sheetName: "Summary", address: "B3" },
    "=JAYANT_CUSTOM(10,20)",
  );
}
