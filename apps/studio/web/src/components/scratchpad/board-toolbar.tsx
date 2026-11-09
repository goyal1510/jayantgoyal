"use client";

import Link from "next/link";
import { Archive, Columns3, List, RefreshCw, Settings2 } from "lucide-react";
import { Button } from "@jayantgoyal/web-ui/button";
import { SearchField } from "@/components/workspace/search-field";
import type { BoardPreferences } from "@/lib/scratchpad/types";
export function BoardToolbar({
  prefs,
  busy,
  query,
  archived,
  onPreference,
  onQuery,
  onArchived,
  onRefresh,
}: {
  prefs: BoardPreferences;
  busy: boolean;
  query: string;
  archived: boolean;
  onPreference: (prefs: BoardPreferences) => void;
  onQuery: (value: string) => void;
  onArchived: () => void;
  onRefresh: () => void;
}) {
  return (
    <section
      aria-label="Board controls"
      className="flex flex-wrap items-center gap-2"
    >
      <div className="min-w-0 flex-1 basis-52">
        <SearchField
          aria-label="Search card titles"
          placeholder="Search card titles…"
          maxLength={120}
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          className="h-9"
        />
      </div>
      <div
        role="group"
        aria-label="Card view"
        className="flex items-center gap-1"
      >
        {(["board", "list"] as const).map((view) => (
          <Button
            key={view}
            size="sm"
            variant={prefs.view === view ? "secondary" : "ghost"}
            aria-pressed={prefs.view === view}
            disabled={busy}
            onClick={() => onPreference({ view })}
          >
            {view === "board" ? (
              <Columns3 aria-hidden="true" />
            ) : (
              <List aria-hidden="true" />
            )}
            {view === "board" ? "Board" : "List"}
          </Button>
        ))}
      </div>
      <Button
        size="sm"
        variant={archived ? "secondary" : "ghost"}
        aria-pressed={archived}
        disabled={busy}
        onClick={onArchived}
      >
        <Archive aria-hidden="true" />
        Archived
      </Button>
      <Button size="sm" variant="ghost" disabled={busy} onClick={onRefresh}>
        <RefreshCw aria-hidden="true" />
        <span className="sr-only">Refresh</span>
      </Button>
      <Button asChild size="sm" variant="outline">
        <Link href="/scratchpad/settings">
          <Settings2 aria-hidden="true" />
          Settings
        </Link>
      </Button>
    </section>
  );
}
