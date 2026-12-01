type CellScalar = string | number | boolean | null;

export type WorkbookSnapshot = {
  engine: "univer";
  engineVersion: "1.6.2";
  schemaVersion: 1;
  data: unknown;
};

export type CellReference = {
  workbookId: string;
  sheetName: string;
  address: string;
};

type WorkbookDefinition = {
  id: string;
  name: string;
  sheets: { id: string; name: string; values?: CellScalar[][] }[];
};

/** Only application-defined implementations may be registered; never accept executable user input. */
export type TrustedFunction = {
  name: string;
  version: number;
  description: string;
  calculate: (...arguments_: unknown[]) => string | number | boolean;
};

/** Application boundary around the local spreadsheet engine; cloud persistence is a separate concern. */
export interface SpreadsheetEngine {
  createWorkbook(definition: WorkbookDefinition, makeCurrent?: boolean): string;
  loadWorkbook(snapshot: WorkbookSnapshot): string;
  saveWorkbook(workbookId: string): WorkbookSnapshot;
  listWorkbooks(): { id: string; name: string }[];
  activateWorkbook(workbookId: string): void;
  getCellValue(reference: CellReference): CellScalar;
  getRangeValues(reference: CellReference): CellScalar[][];
  setCellValue(reference: CellReference, value: CellScalar): void;
  recalculateWorkbook(): Promise<void>;
  registerCustomFunction(definition: TrustedFunction): () => void;
  renameWorkbook(workbookId: string, name: string): void;
  unloadWorkbook(workbookId: string): void;
  dispose(): void;
}
