"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, FolderOpen, Plus, Search, Table2 } from "lucide-react";
import { Button } from "@jayantgoyal/web-ui/button";
import { Input } from "@jayantgoyal/web-ui/input";
import { PendingIndicator } from "@jayantgoyal/web-ui/pending-indicator";
import { CompactPageHeader } from "@jayantgoyal/web-ui/compact-page-header";
import type { SavedSpreadsheet } from "@/lib/spreadsheet/document";

export function SpreadsheetDashboard() {
  const [files, setFiles] = useState<SavedSpreadsheet[] | null>(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/spreadsheet", {
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (response) => {
        if (
          !response.headers.get("content-type")?.includes("application/json") ||
          response.redirected
        )
          throw new Error("Sign in again to open your spreadsheets.");
        const data = await response.json();
        if (!response.ok)
          throw new Error(data.error || "Could not load spreadsheets.");
        if (!Array.isArray(data.files))
          throw new Error("Could not load spreadsheets.");
        return data.files;
      })
      .then((data) => {
        if (!controller.signal.aborted) setFiles(data);
      })
      .catch((cause) => {
        if (!controller.signal.aborted) setError(cause.message);
      });
    return () => controller.abort();
  }, [retry]);
  const visible = files?.filter((file) =>
    file.name.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <div className="space-y-6">
      <CompactPageHeader
        title="Spreadsheets"
        actions={
          <Button asChild size="sm">
            <Link href="/spreadsheet/new">
              <Plus className="size-4" />
              New spreadsheet
            </Link>
          </Button>
        }
      />
      <div className="flex items-center gap-3">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search spreadsheets"
            placeholder="Search spreadsheets…"
            className="pl-9"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <Button asChild variant="ghost" size="sm">
          <Link href="/files/Spreadsheets">
            <FolderOpen className="size-4" />
            Organize in Files
            <ArrowUpRight className="size-3.5" />
          </Link>
        </Button>
      </div>
      {error ? (
        <div role="alert" className="space-y-3">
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
      ) : files === null ? (
        <PendingIndicator label="Loading spreadsheets" className="min-h-48" />
      ) : files.length === 0 ? (
        <div className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-xl border border-dashed text-center">
          <Table2 className="size-9 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            Create your first spreadsheet.
          </p>
          <Button asChild variant="outline" size="sm">
            <Link href="/spreadsheet/new">
              <Plus className="size-4" />
              Blank spreadsheet
            </Link>
          </Button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border">
          <div className="flex border-b bg-muted/30 px-4 py-2 text-xs text-muted-foreground">
            <span className="flex-1">Name</span>
            <span className="hidden sm:inline">Last saved</span>
          </div>
          {!visible?.length && (
            <p className="p-6 text-center text-sm text-muted-foreground">
              No spreadsheets match your search.
            </p>
          )}
          {visible?.map((file) => (
            <Link
              key={file.id}
              href={`/spreadsheet/${file.id}`}
              className="flex min-h-16 items-center gap-3 border-b px-4 py-3 last:border-b-0 hover:bg-muted/40"
            >
              <span className="flex size-9 items-center justify-center rounded-lg bg-primary/20">
                <Table2 className="size-4" />
              </span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium">
                {file.name}
              </span>
              <time className="hidden text-xs text-muted-foreground sm:inline">
                {new Date(file.revision).toLocaleDateString(undefined, {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </time>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
