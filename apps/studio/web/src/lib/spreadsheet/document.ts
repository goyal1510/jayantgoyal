import type { WorkbookSnapshot } from "./engine/adapter";

export const SPREADSHEET_SUFFIX = ".studio-sheet.json";
export const MAX_DOCUMENT_BYTES = 2 * 1024 * 1024;
export type SpreadsheetDocument = {
  format: "studio-spreadsheet";
  version: 1;
  activeWorkbookId: string;
  workbooks: WorkbookSnapshot[];
};
export type SavedSpreadsheet = { id: string; name: string; revision: string };

export function isSpreadsheetFile(name: string) {
  return name.endsWith(SPREADSHEET_SUFFIX);
}

/** Validate the native snapshot envelope without executing formulas or accepting provider-specific URLs. */
export function parseSpreadsheetDocument(value: unknown): SpreadsheetDocument {
  if (!value || typeof value !== "object")
    throw new Error("Invalid spreadsheet document.");
  const doc = value as SpreadsheetDocument;
  if (
    doc.format !== "studio-spreadsheet" ||
    doc.version !== 1 ||
    !Array.isArray(doc.workbooks) ||
    !doc.workbooks.length ||
    doc.workbooks.length > 20 ||
    typeof doc.activeWorkbookId !== "string"
  ) {
    throw new Error("Unsupported spreadsheet document.");
  }
  const ids = new Set<string>();
  for (const snapshot of doc.workbooks) {
    if (
      !snapshot ||
      snapshot.engine !== "univer" ||
      snapshot.engineVersion !== "1.6.2" ||
      snapshot.schemaVersion !== 1 ||
      !snapshot.data ||
      typeof snapshot.data !== "object"
    ) {
      throw new Error("Unsupported workbook snapshot.");
    }
    const data = snapshot.data as {
      id?: unknown;
      sheets?: unknown;
      sheetOrder?: unknown;
    };
    if (
      typeof data.id !== "string" ||
      !/^[\w-]{1,100}$/.test(data.id) ||
      ids.has(data.id) ||
      !data.sheets ||
      typeof data.sheets !== "object" ||
      Array.isArray(data.sheets) ||
      !Array.isArray(data.sheetOrder) ||
      data.sheetOrder.length > 100 ||
      !data.sheetOrder.length ||
      data.sheetOrder.some(
        (id) =>
          typeof id !== "string" || !Object.hasOwn(data.sheets as object, id),
      )
    ) {
      throw new Error("Invalid workbook structure.");
    }
    ids.add(data.id);
  }
  if (!ids.has(doc.activeWorkbookId))
    throw new Error("Active workbook is missing.");
  if (
    new TextEncoder().encode(JSON.stringify(doc)).byteLength >
    MAX_DOCUMENT_BYTES
  ) {
    throw new Error("This spreadsheet exceeds the 2 MB cloud-save limit.");
  }
  return doc;
}
