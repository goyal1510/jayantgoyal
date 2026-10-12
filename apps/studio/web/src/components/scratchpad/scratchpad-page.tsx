"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@jayantgoyal/web-ui/button";
import { Input } from "@jayantgoyal/web-ui/input";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  loadBoard,
  saveBoard,
  saveBoardPreferences,
} from "@/lib/scratchpad/client";
import type {
  Board,
  BoardCard,
  BoardColumn,
  BoardData,
  BoardPreferences,
} from "@/lib/scratchpad/types";
import { BoardCards } from "./board-cards";
import { CardDialog } from "./card-dialog";
import { BoardSettings } from "./board-settings";
import {
  BoardStructureDialog,
  type StructureSelection,
} from "./structure-dialog";
export function ScratchpadPage() {
  const [data, setData] = useState<BoardData | null>(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false);
  const [board, setBoard] = useState(""),
    [query, setQuery] = useState(""),
    [page, setPage] = useState(1),
    [archived, setArchived] = useState(false),
    [settings, setSettings] = useState(false),
    [refresh, setRefresh] = useState(0);
  const [prefs, setPrefs] = useState<BoardPreferences>({
      view: "board",
      group_by: "status",
    }),
    [dialog, setDialog] = useState<{ card?: BoardCard } | null>(null),
    [structure, setStructure] = useState<StructureSelection | null>(null);
  const appliedPreferences = useRef(false);
  const reload = useCallback(() => setRefresh((n) => n + 1), []);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    const params = new URLSearchParams({
      page: String(page),
      archived: archived ? "1" : "0",
    });
    if (board) params.set("board", board);
    if (query) params.set("q", query);
    const timer = setTimeout(() => {
      void loadBoard(params, controller.signal)
        .then((next) => {
          if (!controller.signal.aborted) {
            setData(next);
            if (!appliedPreferences.current) {
              appliedPreferences.current = true;
              setPrefs({
                view: "board",
                group_by: "status",
                ...next.preferences,
              });
            }
          }
        })
        .catch((e) => {
          if (!controller.signal.aborted)
            setError(e instanceof Error ? e.message : "Unable to load board.");
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, 150);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [board, page, query, archived, refresh]);
  useEffect(() => {
    if (!data?.userId || !data.boardId) return;
    const client = createSupabaseBrowserClient();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const changed = () => {
      clearTimeout(timer);
      timer = setTimeout(reload, 250);
    };
    let channel = client.channel(`scratchpad:${data.boardId}`);
    for (const table of [
      "scratchpad_entries",
      "scratchpad_statuses",
      "scratchpad_groups",
      "scratchpad_links",
      "scratchpad_attachments",
    ])
      channel = channel.on(
        "postgres_changes",
        {
          event: "*",
          schema: "studio",
          table,
          filter: `user_id=eq.${data.userId}`,
        },
        changed,
      );
    channel.subscribe((status) => {
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT")
        toast.error("Live updates disconnected. Refresh to see changes.");
    });
    window.addEventListener("focus", changed);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", changed);
      void client.removeChannel(channel);
    };
  }, [data?.userId, data?.boardId, reload]);
  async function preference(next: BoardPreferences) {
    setBusy(true);
    try {
      const value = {
        ...prefs,
        ...next,
        selected_board: next.selected_board ?? data?.boardId ?? undefined,
      };
      await saveBoardPreferences(value);
      setPrefs(value);
      if (next.selected_board) {
        setBoard(next.selected_board);
        setPage(1);
      }
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : "Unable to save preference.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function mutate(action: string, payload: Record<string, unknown>) {
    setBusy(true);
    try {
      await saveBoard(action, payload);
      reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Unable to update board.");
    } finally {
      setBusy(false);
    }
  }
  function remove(
    type: "board" | "status" | "group",
    item: Board | BoardColumn,
  ) {
    if (
      confirm(
        type === "board"
          ? `Delete ${item.name} and every card in it? This cannot be undone.`
          : `Delete ${item.name}?`,
      )
    ) {
      void mutate(`${type}.delete`, { id: item.id });
      if (type === "board") setBoard("");
    }
  }
  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">
            Sync Scratchpad
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Personal boards for tasks, notes, code, links, and documents.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => setStructure({ type: "board" })}
          >
            Create board
          </Button>
          <Button
            disabled={!data?.boardId || busy || loading}
            onClick={() => setDialog({})}
          >
            <Plus aria-hidden="true" />
            New card
          </Button>
        </div>
      </header>
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 rounded border border-destructive/30 p-4"
        >
          <p>{error}</p>
          <Button variant="outline" onClick={reload}>
            Retry
          </Button>
        </div>
      )}
      {loading && (
        <p role="status" className="text-sm text-muted-foreground">
          Loading board…
        </p>
      )}
      {data && !error && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Selected board"
              value={data.boardId ?? ""}
              disabled={busy}
              className="min-h-11 max-w-full rounded border bg-background p-2"
              onChange={(e) =>
                void preference({ selected_board: e.target.value })
              }
            >
              {!data.boards.length && <option value="">No boards</option>}
              {data.boards.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <Input
              className="max-w-xs"
              aria-label="Search card titles"
              placeholder="Search titles"
              maxLength={120}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
            />
            <Button
              variant={archived ? "default" : "outline"}
              aria-pressed={archived}
              onClick={() => {
                setArchived((v) => !v);
                setPage(1);
              }}
            >
              Archived
            </Button>
            <Button
              variant={settings ? "default" : "outline"}
              aria-pressed={settings}
              disabled={!data.boardId}
              onClick={() => setSettings((v) => !v)}
            >
              Settings
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {(["board", "list"] as const).map((view) => (
              <Button
                key={view}
                variant={prefs.view === view ? "default" : "ghost"}
                aria-pressed={prefs.view === view}
                disabled={busy}
                onClick={() => void preference({ view })}
              >
                {view === "board" ? "Board view" : "List view"}
              </Button>
            ))}
            <select
              aria-label="Group cards by"
              className="min-h-11 rounded border bg-background p-2"
              disabled={busy}
              value={prefs.group_by ?? "status"}
              onChange={(e) =>
                void preference({
                  group_by: e.target.value as "status" | "group",
                })
              }
            >
              <option value="status">Group by status</option>
              <option value="group">Group by group</option>
            </select>
            <Button variant="ghost" onClick={reload}>
              Refresh
            </Button>
          </div>
          {settings && (
            <BoardSettings
              data={data}
              busy={busy}
              onEdit={setStructure}
              onDelete={remove}
            />
          )}
          {!data.boardId ? (
            <p className="rounded-xl border p-8 text-muted-foreground">
              Create your first board to organize your work.
            </p>
          ) : (
            <BoardCards
              data={data}
              view={prefs.view ?? "board"}
              groupBy={prefs.group_by ?? "status"}
              busy={busy || loading}
              onEdit={(card) => setDialog({ card })}
              onMove={(card, status, group) =>
                void mutate("card.move", {
                  id: card.id,
                  expected: card.updated_at,
                  status_id: status,
                  group_id: group,
                })
              }
              onArchive={(card) =>
                void mutate("card.archive", {
                  id: card.id,
                  expected: card.updated_at,
                  archived: !card.archived,
                })
              }
              onDelete={(card) => {
                if (confirm("Delete this card? This cannot be undone."))
                  void mutate("card.delete", {
                    id: card.id,
                    expected: card.updated_at,
                  });
              }}
            />
          )}
          {data.boardId && (
            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="outline"
                disabled={page === 1 || loading}
                onClick={() => setPage((n) => n - 1)}
              >
                Previous
              </Button>
              <span className="text-sm">
                Page {page} · {data.total} cards · up to 100 per page
              </span>
              <Button
                variant="outline"
                disabled={page * 100 >= data.total || loading}
                onClick={() => setPage((n) => n + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
      {dialog && data && (
        <CardDialog
          data={data}
          card={dialog.card}
          onClose={() => setDialog(null)}
          onSaved={reload}
        />
      )}
      {structure && (
        <BoardStructureDialog
          selection={structure}
          boardId={data?.boardId ?? null}
          onClose={() => setStructure(null)}
          onSaved={(id) => {
            if (id) {
              setBoard(id);
              setPage(1);
            }
            reload();
          }}
        />
      )}
    </div>
  );
}
