"use client";
import { ConfirmDialog } from "@jayantgoyal/web-ui/confirm-dialog";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ChevronDown, Columns3, Plus } from "lucide-react";
import { toast } from "@jayantgoyal/web-ui/sonner";
import { Button } from "@jayantgoyal/web-ui/button";
import { CompactPageHeader } from "@jayantgoyal/web-ui/compact-page-header";
import { PendingIndicator } from "@jayantgoyal/web-ui/pending-indicator";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@jayantgoyal/web-ui/dropdown-menu";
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
  initialBoard,
  initialCard,
}: {
  view?: "board" | "settings";
  initialBoard?: string;
  initialCard?: string;
}) {
  const {
    data,
    error,
    loading,
    busy,
    query,
    setQuery,
    cardFilter,
    clearCardFilter,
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
  } = useBoard(view === "settings", initialBoard, initialCard);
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
  const activeBoard = data?.boards.find(({ id }) => id === data.boardId);
  return (
    <div className="w-full min-w-0 space-y-4">
      <CompactPageHeader
        title={
          view === "settings"
            ? "Scratchpad Settings"
            : (activeBoard?.name ?? "Sync Scratchpad")
        }
        actions={
          view === "settings" ? (
            <>
              <Button asChild size="sm" variant="outline">
                <Link href="/scratchpad">
                  <ArrowLeft aria-hidden="true" />
                  Back to board
                </Link>
              </Button>
              <Button
                size="sm"
                disabled={busy || loading}
                onClick={() => setStructure({ type: "board" })}
              >
                Create board
              </Button>
            </>
          ) : (
            <>
              {data && data.boards.length > 1 && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy || loading}
                    >
                      Switch board
                      <ChevronDown aria-hidden="true" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuRadioGroup
                      value={data.boardId ?? ""}
                      onValueChange={selectBoard}
                    >
                      {data.boards.map(({ id, name }) => (
                        <DropdownMenuRadioItem key={id} value={id}>
                          {name}
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
              <Button
                size="sm"
                disabled={!data?.boardId || busy || loading}
                onClick={() => setDialog({})}
              >
                <Plus aria-hidden="true" />
                New card
              </Button>
            </>
          )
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
      {loading && !data && (
        <PendingIndicator
          label={
            view === "settings"
              ? "Loading Scratchpad settings"
              : "Loading board"
          }
          className="min-h-32"
        />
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
              {cardFilter && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm">
                  <span>
                    {loading || data.cards.length
                      ? "Showing linked card"
                      : "This card is unavailable"}
                  </span>
                  <Button size="sm" variant="outline" onClick={clearCardFilter}>
                    Show all cards
                  </Button>
                </div>
              )}
              <BoardToolbar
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
                  clearCardFilter();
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
                    Create Your First Board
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
                  {(data.total > 100 || page > 1) && (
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
                  )}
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
          onConfirm={async () => {
            const deleted =
              deleting.type === "card"
                ? await mutate("card.delete", {
                    id: deleting.item.id,
                    expected: deleting.item.updated_at,
                  })
                : await remove(deleting.type, deleting.item);
            if (deleted) toast.success("Deleted.");
            return deleted;
          }}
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
