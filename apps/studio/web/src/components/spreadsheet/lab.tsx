"use client";
import "@univerjs/preset-sheets-core/lib/index.css";

import dynamic from "next/dynamic";
import { PendingIndicator } from "@jayantgoyal/web-ui/pending-indicator";
import { useEffect, useState } from "react";
import { Button } from "@jayantgoyal/web-ui/button";
import type {
  SavedSpreadsheet,
  SpreadsheetDocument,
} from "@/lib/spreadsheet/document";

const Editor = dynamic(() => import("./univer-lab"), {
  ssr: false,
  loading: () => (
    <PendingIndicator label="Loading spreadsheet engine" className="min-h-96" />
  ),
});

export function SpreadsheetLab() {
  return <Editor sample />;
}

export function SpreadsheetClient({ fileId }: { fileId: string }) {
  const [data, setData] = useState<{
    file: SavedSpreadsheet;
    document: SpreadsheetDocument;
  } | null>(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (fileId === "new") return;
    const controller = new AbortController();
    void fetch(`/api/spreadsheet?id=${encodeURIComponent(fileId)}`, {
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (response) => {
        if (
          !response.headers.get("content-type")?.includes("application/json") ||
          response.redirected
        )
          throw new Error("Sign in again to open your spreadsheet.");
        const result = await response.json();
        if (!response.ok)
          throw new Error(result.error || "Could not open this spreadsheet.");
        if (!result.file?.id || !result.document?.workbooks)
          throw new Error("Could not open this spreadsheet.");
        return result;
      })
      .then((result) => {
        if (!controller.signal.aborted) setData(result);
      })
      .catch((cause) => {
        if (!controller.signal.aborted) setError(cause.message);
      });
    return () => controller.abort();
  }, [fileId, retry]);
  if (fileId === "new") return <Editor />;
  if (error)
    return (
      <div role="alert" className="space-y-3 p-6">
        <p>{error}</p>
        <Button
          variant="outline"
          onClick={() => {
            setError("");
            setRetry((value) => value + 1);
          }}
        >
          Retry
        </Button>
      </div>
    );
  if (!data)
    return (
      <PendingIndicator label="Opening spreadsheet" className="min-h-96" />
    );
  return <Editor initialDocument={data.document} initialFile={data.file} />;
}
