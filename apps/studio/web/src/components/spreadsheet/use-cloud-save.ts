"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { toast } from "@jayantgoyal/web-ui/sonner";
import {
  SpreadsheetAutosave,
  SpreadsheetSaveError,
} from "@/lib/spreadsheet/autosave";
import type {
  SavedSpreadsheet,
  SpreadsheetDocument,
} from "@/lib/spreadsheet/document";

/** Keep the coordinator stable across render/SDK changes; only acknowledged revisions change the document URL. */
export function useCloudSave(options: {
  initialFile?: SavedSpreadsheet;
  name: string;
  ready: boolean;
  sample: boolean;
  capture: () => Promise<SpreadsheetDocument>;
}) {
  const latest = useRef(options);
  latest.current = options;
  const [id] = useState(() => options.initialFile?.id ?? crypto.randomUUID());
  const [autosave] = useState(
    () =>
      new SpreadsheetAutosave({
        file: options.initialFile,
        capture: () => latest.current.capture(),
        persist: async (document, file) => {
          const name = latest.current.name.trim();
          if (!name)
            throw new SpreadsheetSaveError(
              "Give your spreadsheet a name to save it.",
              false,
            );
          const response = await fetch("/api/spreadsheet", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              id,
              name,
              revision: file?.revision ?? null,
              document,
            }),
          });
          if (
            response.redirected ||
            !response.headers.get("content-type")?.includes("application/json")
          )
            throw new SpreadsheetSaveError(
              "Sign in again to save your changes. Keep this tab open.",
              false,
            );
          const result = await response.json();
          if (!response.ok || !result.file?.id || !result.file?.revision)
            throw new SpreadsheetSaveError(
              result.error ||
                "Could not confirm your save. Your changes are still open.",
              response.status >= 500 || response.status === 429,
            );
          return result.file;
        },
        onSaved: (file) => {
          if (
            !latest.current.sample &&
            window.location.pathname.startsWith("/spreadsheet/")
          )
            window.history.replaceState(null, "", `/spreadsheet/${file.id}`);
        },
        onError: (message) => toast.error(message),
      }),
  );
  useEffect(() => {
    autosave.resume();
    return () => autosave.dispose();
  }, [autosave]);
  const state = useSyncExternalStore(
    autosave.subscribe,
    autosave.getSnapshot,
    autosave.getSnapshot,
  );
  useEffect(() => {
    autosave.setEnabled(options.ready && !options.sample);
    return () => autosave.setEnabled(false);
  }, [autosave, options.ready, options.sample]);
  useEffect(() => {
    const online = autosave.reconnect;
    window.addEventListener("online", online);
    return () => window.removeEventListener("online", online);
  }, [autosave]);
  return {
    ...state,
    changed: autosave.changed,
    hasChanges: autosave.hasChanges,
    flush: autosave.flush,
  };
}
