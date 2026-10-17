"use client";
import { ConfirmDialog } from "@jayantgoyal/web-ui/confirm-dialog";
import Link from "next/link";
import { useState } from "react";
import { Columns3, Plus, Settings2, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@jayantgoyal/web-ui/button";
import { WorkspaceHeader } from "@jayantgoyal/web-ui/workspace-header";
import type { Board, BoardColumn, BoardCard } from "@/lib/scratchpad/types";
import { BoardCards } from "./board-cards";
import { BoardToolbar } from "./board-toolbar";
import { CardDialog } from "./card-dialog";
import { BoardSettings } from "./board-settings";
import {
  BoardStructureDialog,
  type StructureSelection,
} from "./structure-dialog";
import { useBoard } from "./use-board";
export function ScratchpadPage({
  view = "board",
}: {
  view?: "board" | "settings";
}) {
  const {
    data,
    error,
    loading,
    busy,
    query,
    setQuery,
    page,
    setPage,
    archived,
    setArchived,
    prefs,
    preference,
    mutate,
    remove,
    reload,
    selectBoard,
  } = useBoard(view === "settings");
  const [dialog, setDialog] = useState<{
    card?: BoardCard;
    status?: string;
  } | null>(null);
  const [deleting, setDeleting] = useState<
    | { type: "card"; item: BoardCard }
    | { type: "board" | "status" | "tag"; item: Board | BoardColumn }
    | null
  >(null);
  const [structure, setStructure] = useState<StructureSelection | null>(null);
  return (
    <div className="min-w-0 w-full space-y-6">
      <WorkspaceHeader
        icon={view === "settings" ? Settings2 : Columns3}
        title={view === "settings" ? "Scratchpad settings" : "Sync Scratchpad"}
        description={
          view === "settings"
            ? "Manage your boards, status columns, tags and due-time preferences."
            : "Your everyday workspace for tasks, notes, code, links and files."
        }
        tone="lavender"
        actions={
          <>
            {view === "settings" ? (
              <>
                <Button
                  asChild
                  variant="outline"
                  className="min-h-11 rounded-xl"
                >
                  <Link href="/scratchpad">
                    <ArrowLeft className="size-4" aria-hidden="true" />
                    Back to board
                  </Link>
                </Button>
                <Button
                  disabled={busy || loading}
                  onClick={() => setStructure({ type: "board" })}
                  className="min-h-11 rounded-xl"
                >
                  Create board
                </Button>
              </>
            ) : (
              <Button
                disabled={!data?.boardId || busy || loading}
                onClick={() => setDialog({})}
                className="min-h-11 rounded-xl"
              >
                <Plus aria-hidden="true" />
                New card
              </Button>
            )}
          </>
        }
      />
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 rounded-2xl border border-destructive/30 p-4"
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
          {view === "settings" ? (
            <BoardSettings
              data={data}
              prefs={prefs}
              busy={busy || loading}
              onEdit={setStructure}
              onDelete={(type, item) => setDeleting({ type, item })}
              onPreference={(next) => void preference(next)}
            />
          ) : (
            <>
              <BoardToolbar
                data={data}
                prefs={prefs}
                busy={busy || loading}
                query={query}
                archived={archived}
                onPreference={(next) => void preference(next)}
                onQuery={(value) => {
                  setQuery(value);
                  setPage(1);
                }}
                onArchived={() => {
                  setArchived((v) => !v);
                  setPage(1);
                }}
                onRefresh={reload}
              />
              {!data.boardId ? (
                <section className="space-y-4 rounded-[1.75rem] border border-dashed p-8 text-center sm:p-12">
                  <Columns3
                    className="mx-auto size-8 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <h2 className="text-xl font-semibold">
                    A place for everything you’re working on
                  </h2>
                  <p className="text-muted-foreground">
                    Create a board, shape your own statuses and tags, then add
                    your first card.
                  </p>
                  <Button asChild disabled={busy}>
                    <Link href="/scratchpad/settings">
                      Create your first board
                    </Link>
                  </Button>
                </section>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                    <h2 className="min-w-0 break-words text-xl font-semibold tracking-tight">
                      {data.boards.find((b) => b.id === data.boardId)?.name}
                      {archived && (
                        <span className="ml-2 text-sm font-normal text-muted-foreground">
                          Archived cards
                        </span>
                      )}
                    </h2>
                    <p className="text-xs leading-5 text-muted-foreground">
                      {prefs.view === "list"
                        ? "Open a card to edit its details."
                        : "Drag the handle to change status, or use a card’s dropdown."}
                    </p>
                  </div>
                  <BoardCards
                    data={data}
                    view={prefs.view ?? "board"}
                    busy={busy || loading}
                    onEdit={(card) => setDialog({ card })}
                    onCreate={(status) => setDialog({ status })}
                    onMove={(card, status) => {
                      void mutate("card.move", {
                        id: card.id,
                        expected: card.updated_at,
                        status_id: status,
                      }).then((saved) => {
                        if (saved) toast.success("Card moved");
                      });
                    }}
                    onArchive={(card) =>
                      void mutate("card.archive", {
                        id: card.id,
                        expected: card.updated_at,
                        archived: !card.archived,
                      })
                    }
                    onDelete={(card) =>
                      setDeleting({ type: "card", item: card })
                    }
                  />
                  <footer className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card p-4">
                    <p className="text-sm text-muted-foreground">
                      Page {page} · {data.total} cards · up to 100 per page
                    </p>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        disabled={page === 1 || loading || busy}
                        onClick={() => setPage((n) => n - 1)}
                        className="min-h-11 rounded-xl"
                      >
                        Previous
                      </Button>
                      <Button
                        variant="outline"
                        disabled={page * 100 >= data.total || loading || busy}
                        onClick={() => setPage((n) => n + 1)}
                        className="min-h-11 rounded-xl"
                      >
                        Next
                      </Button>
                    </div>
                  </footer>
                </>
              )}
            </>
          )}
        </>
      )}
      {deleting && (
        <ConfirmDialog
          title={`Delete ${deleting.type}?`}
          description={
            deleting.type === "card"
              ? "This permanently deletes the card. Attached files remain in File Manager."
              : deleting.type === "board"
                ? `Delete ${deleting.item.name} and every card in it? This cannot be undone.`
                : deleting.type === "tag"
                  ? `Delete ${deleting.item.name} and remove this tag from all cards? Your cards will remain.`
                  : `Delete ${deleting.item.name}? Move cards to another status first.`
          }
          onConfirm={() =>
            deleting.type === "card"
              ? mutate("card.delete", {
                  id: deleting.item.id,
                  expected: deleting.item.updated_at,
                })
              : remove(deleting.type, deleting.item)
          }
          onClose={() => setDeleting(null)}
        />
      )}
      {dialog && data && (
        <CardDialog
          data={data}
          card={dialog.card}
          initialStatus={dialog.status}
          timeZone={prefs.time_zone}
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
            if (id) selectBoard(id);
            reload();
          }}
        />
      )}
    </div>
  );
}
