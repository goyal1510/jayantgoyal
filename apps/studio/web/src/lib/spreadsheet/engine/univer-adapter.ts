import {
  IUniverInstanceService,
  LocaleType,
  type IWorkbookData,
  type Univer,
} from "@univerjs/core";
import type { FUniver } from "@univerjs/core/facade";
import "@univerjs/engine-formula/facade";
import "@univerjs/sheets/facade";
import "@univerjs/sheets-formula/facade";

import type {
  CellReference,
  SpreadsheetEngine,
  WorkbookSnapshot,
} from "./adapter";

/** Wrap a configured Univer runtime. Callers own browser mounting; this adapter owns its disposal. */
export function adaptUniver(univer: Univer, api: FUniver): SpreadsheetEngine {
  const loaded = new Set<string>();
  const workbook = (id: string) => {
    const result = api.getWorkbook(id);
    if (!result) throw new Error("Workbook is not loaded.");
    return result;
  };
  const range = ({ workbookId, sheetName, address }: CellReference) => {
    const sheet = workbook(workbookId).getSheetByName(sheetName);
    if (!sheet) throw new Error("Worksheet does not exist.");
    return sheet.getRange(address);
  };

  return {
    createWorkbook(definition, makeCurrent = true) {
      if (api.getWorkbook(definition.id))
        throw new Error("Workbook is already loaded.");
      const data: Partial<IWorkbookData> = {
        id: definition.id,
        name: definition.name,
        locale: LocaleType.EN_US,
        sheetOrder: definition.sheets.map((sheet) => sheet.id),
        sheets: Object.fromEntries(
          definition.sheets.map((sheet) => [
            sheet.id,
            {
              id: sheet.id,
              name: sheet.name,
              rowCount: 600,
              columnCount: 26,
              cellData: Object.fromEntries(
                (sheet.values ?? []).map((row, r) => [
                  r,
                  Object.fromEntries(row.map((value, c) => [c, { v: value }])),
                ]),
              ),
            },
          ]),
        ),
      };
      const id = api.createWorkbook(data, { makeCurrent }).getId();
      loaded.add(id);
      return id;
    },
    loadWorkbook(snapshot: WorkbookSnapshot) {
      if (
        snapshot.engine !== "univer" ||
        snapshot.engineVersion !== "1.6.2" ||
        snapshot.schemaVersion !== 1 ||
        !snapshot.data ||
        typeof snapshot.data !== "object"
      ) {
        throw new Error("Unsupported workbook snapshot.");
      }
      const data = snapshot.data as IWorkbookData;
      if (
        typeof data.id !== "string" ||
        !Array.isArray(data.sheetOrder) ||
        !data.sheets
      ) {
        throw new Error("Invalid workbook snapshot.");
      }
      if (api.getWorkbook(data.id))
        throw new Error("Workbook is already loaded.");
      const id = api.createWorkbook(structuredClone(data)).getId();
      loaded.add(id);
      return id;
    },
    saveWorkbook(workbookId) {
      return {
        engine: "univer",
        engineVersion: "1.6.2",
        schemaVersion: 1,
        data: structuredClone(workbook(workbookId).save()),
      };
    },
    getCellValue(reference) {
      return range(reference).getValue() ?? null;
    },
    listWorkbooks() {
      return [...loaded].map((id) => ({ id, name: workbook(id).getName() }));
    },
    activateWorkbook(id) {
      workbook(id);
      // Facade has no workbook activation method; the public instance service owns runtime focus.
      const instances = univer.__getInjector().get(IUniverInstanceService);
      instances.setCurrentUnitForType(id);
      instances.focusUnit(id);
    },
    getRangeValues(reference) {
      return range(reference)
        .getValues()
        .map((row) => row.map((value) => value ?? null));
    },
    setCellValue(reference, value) {
      if (typeof value === "string" && value.startsWith("="))
        range(reference).setFormula(value);
      else if (value === null) range(reference).clearContent();
      else range(reference).setValue(value);
    },
    async recalculateWorkbook() {
      const formula = api.getFormula();
      formula.executeCalculation();
      await formula.onCalculationResultApplied(10_000);
    },
    registerCustomFunction(definition) {
      if (
        !/^[A-Z][A-Z0-9_]*$/.test(definition.name) ||
        definition.version < 1
      ) {
        throw new Error("Invalid application function definition.");
      }
      const registration = api
        .getFormula()
        .registerFunction(
          definition.name,
          definition.calculate,
          definition.description,
        );
      return () => registration.dispose();
    },
    renameWorkbook(id, name) {
      workbook(id).setName(name);
    },
    unloadWorkbook(id) {
      api.disposeUnit(id);
      loaded.delete(id);
    },
    dispose() {
      univer.dispose();
    },
  };
}
