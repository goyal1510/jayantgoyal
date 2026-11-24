"use client";

import Link from "next/link";
import {
  Archive,
  Columns3,
  List,
  RefreshCw,
  Settings2,
  MoreHorizontal,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@jayantgoyal/web-ui/dropdown-menu";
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
          className="h-10 rounded-lg"
        />
      </div>
      <div
        role="group"
        aria-label="Card view"
        className="flex items-center gap-1 rounded-lg border p-1"
      >
        {(["board", "list"] as const).map((view) => (
          <Button
            key={view}
            size="sm"
            className="h-8 rounded-md"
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
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            size="icon"
            variant="outline"
            className="size-10 rounded-lg"
            aria-label="Board options"
            disabled={busy}
          >
            <MoreHorizontal aria-hidden="true" className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={onArchived}>
            <Archive aria-hidden="true" className="size-4" />
            {archived ? "Show active cards" : "Show archived cards"}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={onRefresh}>
            <RefreshCw aria-hidden="true" className="size-4" />
            Refresh board
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/scratchpad/settings">
              <Settings2 aria-hidden="true" className="size-4" />
              Settings
            </Link>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </section>
  );
}
