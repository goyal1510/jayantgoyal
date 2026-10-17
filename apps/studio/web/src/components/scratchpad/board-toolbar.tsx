"use client";

import { SelectField } from "@jayantgoyal/web-ui/select-field";
import Link from "next/link";
import {
  Archive,
  Columns3,
  List,
  RefreshCw,
  Search,
  Settings2,
} from "lucide-react";
import { Button } from "@jayantgoyal/web-ui/button";
import { Input } from "@jayantgoyal/web-ui/input";
import { Label } from "@jayantgoyal/web-ui/label";
import type { BoardData, BoardPreferences } from "@/lib/scratchpad/types";
export function BoardToolbar({
  data,
  prefs,
  busy,
  query,
  archived,
  onPreference,
  onQuery,
  onArchived,
  onRefresh,
}: {
  data: BoardData;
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
      className="space-y-4 rounded-[1.75rem] border border-border/80 bg-card p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1 basis-56 space-y-2">
          <Label htmlFor="selected-board">Your board</Label>
          <SelectField
            id="selected-board"
            value={data.boardId ?? ""}
            disabled={busy}
            className="h-12 w-full min-w-0 rounded-xl border border-input bg-background px-3 text-sm font-medium"
            onValueChange={(value) => onPreference({ selected_board: value })}
          >
            {!data.boards.length && <option value="">No boards yet</option>}
            {data.boards.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </SelectField>
        </div>
        <div className="relative min-w-0 flex-1 basis-64">
          <Search
            className="pointer-events-none absolute left-3 top-4 size-4 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            aria-label="Search card titles"
            placeholder="Search card titles…"
            maxLength={120}
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            className="h-12 rounded-xl pl-10"
          />
        </div>
        <Button asChild variant="outline" className="h-12 rounded-xl">
          <Link href="/scratchpad/settings">
            <Settings2 className="size-4" aria-hidden="true" />
            Settings
          </Link>
        </Button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-4">
        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Card view"
            className="flex rounded-xl bg-muted/50 p-1"
          >
            {(["board", "list"] as const).map((view) => (
              <Button
                key={view}
                variant={prefs.view === view ? "default" : "ghost"}
                aria-pressed={prefs.view === view}
                disabled={busy}
                onClick={() => onPreference({ view })}
                className="min-h-11 rounded-lg px-3"
              >
                {view === "board" ? (
                  <Columns3 className="size-4" aria-hidden="true" />
                ) : (
                  <List className="size-4" aria-hidden="true" />
                )}
                {view === "board" ? "Board" : "List"}
              </Button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={archived ? "default" : "ghost"}
            aria-pressed={archived}
            disabled={busy}
            onClick={onArchived}
            className="min-h-11 rounded-xl"
          >
            <Archive className="size-4" aria-hidden="true" />
            Archived
          </Button>
          <Button
            variant="ghost"
            disabled={busy}
            onClick={onRefresh}
            className="min-h-11 rounded-xl"
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">Refresh</span>
          </Button>
        </div>
      </div>
    </section>
  );
}
