import type { FUniver } from "@univerjs/core/facade";
import "@univerjs/sheets-numfmt/facade";

/** Format synthetic starter data as a real report without replacing the spreadsheet's native controls. */
export function formatSpreadsheetSample(api: FUniver) {
  const dashboard = api
    .getWorkbook("sample-dashboard")
    ?.getSheetByName("Summary");
  const source = api.getWorkbook("sample-sales")?.getSheetByName("January");
  if (!dashboard || !source) return;
  for (const sheet of [dashboard, source]) {
    sheet.setColumnWidth(0, 250);
    sheet.setColumnWidth(1, 150);
    sheet.setColumnWidth(2, 130);
    sheet.setRowHeights(0, 14, 32);
    sheet.getRange("A1:D14").setFontFamily("Arial").setFontSize(11);
  }
  dashboard.getRange("A1:C1").merge({ isForceMerge: true });
  dashboard
    .getRange("A1")
    .setValue("January Sales")
    .setFontSize(18)
    .setFontWeight("bold");
  dashboard.setRowHeight(0, 52);
  dashboard.getRange("A2").setValue("Total sales");
  dashboard.getRange("A3").setValue("Adjustment");
  dashboard.getRange("A4").setValue("Average per product");
  dashboard.getRange("B4").setFormula("=AVERAGE('[Sales.xlsx]January'!B2:B4)");
  dashboard.getRange("B2:B4").setNumberFormat("#,##0.00");
  dashboard.getRange("B2").setFontSize(16).setFontWeight("bold");
  dashboard.getRange("A6:C6").setValues([["Product", "Sales", "Share"]]);
  dashboard
    .getRange("A6:C6")
    .setBackgroundColor("#e9ecde")
    .setFontColor("#303923")
    .setFontWeight("bold");
  dashboard.getRange("A7:A9").setValues([["Petrol"], ["Diesel"], ["Premium"]]);
  for (let row = 7; row <= 9; row++) {
    dashboard
      .getRange(`B${row}`)
      .setFormula(`='[Sales.xlsx]January'!B${row - 5}`);
    dashboard.getRange(`C${row}`).setFormula(`=B${row}/$B$2`);
  }
  dashboard.getRange("B7:B11").setNumberFormat("#,##0.00");
  dashboard.getRange("C7:C11").setNumberFormat("0.0%");
  dashboard.getRange("A11").setValue("Total");
  dashboard.getRange("B11").setFormula("=SUM(B7:B9)");
  dashboard.getRange("C11").setFormula("=SUM(C7:C9)");
  dashboard
    .getRange("A11:C11")
    .setBackgroundColor("#f2f3eb")
    .setFontColor("#303923")
    .setFontWeight("bold");
  source
    .getRange("A1:B1")
    .setBackgroundColor("#e9ecde")
    .setFontColor("#303923")
    .setFontWeight("bold");
  source.getRange("B2:B4").setNumberFormat("#,##0.00");
}
