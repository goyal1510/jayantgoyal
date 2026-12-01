"use client";
import { useEffect, useRef, useState } from "react";
import { useTheme } from "@jayantgoyal/web-ui/theme-provider";
import {
  CommandType,
  LifecycleStages,
  LocaleType,
  LogLevel,
  createUniver,
} from "@univerjs/presets";
import { CalculationMode } from "@univerjs/sheets-formula";
import { UniverSheetsCorePreset } from "@univerjs/preset-sheets-core";
import EnUS from "@univerjs/preset-sheets-core/locales/en-US";
import { adaptUniver } from "@/lib/spreadsheet/engine/univer-adapter";
import type { SpreadsheetEngine } from "@/lib/spreadsheet/engine/adapter";
import type { SpreadsheetDocument } from "@/lib/spreadsheet/document";
import { studioSpreadsheetTheme } from "@/lib/spreadsheet/engine/theme";
import { formatSpreadsheetSample } from "@/lib/spreadsheet/engine/sample-format";
import { loadSpreadsheetSample } from "@/lib/spreadsheet/sample";
import { JAYANT_CUSTOM } from "@/lib/spreadsheet/functions";

/** Owns browser lifecycle and native edit commits; cloud persistence never touches SDK instances. */
export function useEditorEngine(
  document: SpreadsheetDocument | undefined,
  sample: boolean,
  onChange: () => void,
) {
  const { resolvedTheme } = useTheme();
  const applyDarkMode = useRef<(dark: boolean) => void>(() => {});
  const host = useRef<HTMLDivElement>(null);
  const runtime = useRef<SpreadsheetEngine | null>(null);
  const commitEditing = useRef<() => Promise<unknown>>(async () => {});
  const pendingEdit = useRef<() => boolean>(() => false);
  const [editing, setEditing] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [workbooks, setWorkbooks] = useState<{ id: string; name: string }[]>(
    [],
  );
  const [active, setActive] = useState("");
  const [reset, setReset] = useState(0);
  useEffect(() => {
    if (!host.current) return;
    let disposed = false;
    let stopWaiting = () => {};
    let stopChanges = () => {};
    const container = window.document.createElement("div");
    container.style.height = "100%";
    container.style.width = "100%";
    host.current.append(container);
    const { univer, univerAPI } = createUniver({
      locale: LocaleType.EN_US,
      locales: { [LocaleType.EN_US]: EnUS },
      theme: studioSpreadsheetTheme,
      darkMode: window.document.documentElement.classList.contains("dark"),
      logLevel: LogLevel.ERROR,
      presets: [
        UniverSheetsCorePreset({
          container,
          formula: { initialFormulaComputing: CalculationMode.FORCED },
        }),
      ],
    });
    applyDarkMode.current = (dark) => univerAPI.toggleDarkMode(dark);
    const engine = adaptUniver(univer, univerAPI);
    runtime.current = engine;
    pendingEdit.current = () =>
      univerAPI.getActiveWorkbook()?.isCellEditing() ?? false;
    commitEditing.current = async () => {
      await univerAPI.getActiveWorkbook()?.endEditingAsync(true);
    };
    if (document && reset === 0) {
      engine.registerCustomFunction(JAYANT_CUSTOM);
      for (const book of document.workbooks) engine.loadWorkbook(book);
      engine.activateWorkbook(document.activeWorkbookId);
    } else if (sample) {
      loadSpreadsheetSample(engine);
      formatSpreadsheetSample(univerAPI);
    } else {
      engine.registerCustomFunction(JAYANT_CUSTOM);
      engine.createWorkbook({
        id: crypto.randomUUID(),
        name: "Untitled",
        sheets: [{ id: "sheet-1", name: "Sheet 1" }],
      });
    }
    const initialized = new Promise<void>((resolve) => {
      if (univerAPI.getCurrentLifecycleStage() >= LifecycleStages.Steady)
        return resolve();
      const listener = univerAPI.addEvent(
        univerAPI.Event.LifeCycleChanged,
        ({ stage }) => {
          if (stage >= LifecycleStages.Steady) {
            listener.dispose();
            resolve();
          }
        },
      );
      stopWaiting = () => listener.dispose();
    });
    void initialized
      .then(async () => {
        if (disposed) return;
        await engine.recalculateWorkbook();
        if (disposed) return;
        setWorkbooks(engine.listWorkbooks());
        setActive(univerAPI.getActiveWorkbook()!.getId());
        setReady(true);
        const subscription = univerAPI.addEvent(
          univerAPI.Event.CommandExecuted,
          ({ type, id }) => {
            if (
              type === CommandType.MUTATION &&
              id.startsWith("sheet.mutation.")
            )
              onChange();
          },
        );
        const editStarted = univerAPI.addEvent(
          univerAPI.Event.SheetEditStarted,
          () => setEditing(true),
        );
        const editEnded = univerAPI.addEvent(
          univerAPI.Event.SheetEditEnded,
          () => setEditing(false),
        );
        stopChanges = () => {
          subscription.dispose();
          editStarted.dispose();
          editEnded.dispose();
        };
      })
      .catch(() => {
        if (!disposed)
          setError("Could not open the spreadsheet. Try reopening it.");
      });
    return () => {
      disposed = true;
      stopWaiting();
      stopChanges();
      runtime.current = null;
      applyDarkMode.current = () => {};
      pendingEdit.current = () => false;
      queueMicrotask(() => {
        engine.dispose();
        container.remove();
      });
    };
  }, [document, sample, reset, onChange]);
  useEffect(() => {
    if (resolvedTheme === "dark" || resolvedTheme === "light")
      applyDarkMode.current(resolvedTheme === "dark");
  }, [resolvedTheme]);
  return {
    host,
    ready,
    error,
    workbooks,
    active,
    editing,
    hasPendingEdit: () => pendingEdit.current(),
    finishEditing: () => commitEditing.current(),
    async capture(commit = true): Promise<SpreadsheetDocument> {
      if (!runtime.current || !ready)
        throw new Error("The spreadsheet is still loading.");
      if (commit) await commitEditing.current();
      await runtime.current.recalculateWorkbook();
      return {
        format: "studio-spreadsheet",
        version: 1,
        activeWorkbookId: active,
        workbooks: runtime.current
          .listWorkbooks()
          .map(({ id }) => runtime.current!.saveWorkbook(id)),
      };
    },
    async activate(id: string) {
      await commitEditing.current();
      runtime.current?.activateWorkbook(id);
      setActive(id);
    },
    async updateSample() {
      runtime.current?.setCellValue(
        { workbookId: "sample-sales", sheetName: "January", address: "B4" },
        4000,
      );
      await runtime.current?.recalculateWorkbook();
    },
    resetSample() {
      setReady(false);
      setEditing(false);
      setError(null);
      setReset((value) => value + 1);
      onChange();
    },
  };
}
