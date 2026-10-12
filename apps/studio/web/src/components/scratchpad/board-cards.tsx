"use client";
import { useState } from "react";
import { Button } from "@jayantgoyal/web-ui/button";
import { ItemIcon } from "@/components/workspace/appearance-picker";
import { FileViewer } from "@/components/file-manager/file-viewer";
import type { DirectoryListingItem } from "@/lib/file-manager/types";
import type { BoardCard, BoardData } from "@/lib/scratchpad/types";
export function BoardCards({
  data,
  view,
  groupBy,
  busy,
  onEdit,
  onMove,
  onArchive,
  onDelete,
}: {
  data: BoardData;
  view: "board" | "list";
  groupBy: "status" | "group";
  busy: boolean;
  onEdit: (card: BoardCard) => void;
  onMove: (card: BoardCard, status: string, group: string | null) => void;
  onArchive: (card: BoardCard) => void;
  onDelete: (card: BoardCard) => void;
}) {
  const [file, setFile] = useState<DirectoryListingItem | null>(null);
  const columns =
    groupBy === "status"
      ? data.statuses
      : [
          { id: "", name: "Ungrouped", color: "sage", icon: "folder" },
          ...data.groups,
        ];
  function renderCard(card: BoardCard) {
    return (
      <article
        key={card.id}
        className="min-w-0 space-y-3 rounded-xl border bg-background p-4 shadow-sm"
      >
        <button
          className="min-h-11 w-full break-words text-left font-medium"
          onClick={() => onEdit(card)}
        >
          {card.title}
        </button>
        {card.content && (
          <p
            className={`whitespace-pre-wrap break-words text-sm text-muted-foreground ${card.entry_type === "code" ? "font-mono" : ""}`}
          >
            {card.content.slice(0, 260)}
            {card.content.length > 260 && "…"}
          </p>
        )}
        {data.links
          .filter((l) => l.entry_id === card.id)
          .map((l) => (
            <a
              key={l.url}
              href={l.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block min-h-11 break-all text-sm underline underline-offset-4"
            >
              {l.url}
            </a>
          ))}
        {data.attachments
          .filter((a) => a.entry_id === card.id)
          .map((a) =>
            a.file ? (
              <Button
                key={a.file_id}
                variant="outline"
                className="h-auto min-h-11 max-w-full whitespace-normal break-all"
                onClick={() => setFile(a.file)}
              >
                {a.file.display_name ?? a.file.file_name}
              </Button>
            ) : (
              <p key={a.file_id} className="text-xs text-muted-foreground">
                Attached file is unavailable. Restore it in File Manager.
              </p>
            ),
          )}
        <div className="grid gap-2 sm:grid-cols-2">
          <select
            aria-label={`Status for ${card.title}`}
            className="min-h-11 min-w-0 rounded border bg-background p-2 text-sm"
            value={card.status_id}
            disabled={busy}
            onChange={(e) => onMove(card, e.target.value, card.group_id)}
          >
            {data.statuses.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select
            aria-label={`Group for ${card.title}`}
            className="min-h-11 min-w-0 rounded border bg-background p-2 text-sm"
            value={card.group_id ?? ""}
            disabled={busy}
            onChange={(e) =>
              onMove(card, card.status_id, e.target.value || null)
            }
          >
            <option value="">Ungrouped</option>
            {data.groups.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap gap-1">
          <Button
            size="sm"
            variant="ghost"
            disabled={busy}
            onClick={() => onEdit(card)}
          >
            Edit
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={busy}
            onClick={() => onArchive(card)}
          >
            {card.archived ? "Unarchive" : "Archive"}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={busy}
            onClick={() => onDelete(card)}
          >
            Delete
          </Button>
        </div>
      </article>
    );
  }
  return (
    <>
      <div
        className={
          view === "board"
            ? "grid gap-4 md:grid-cols-2 xl:grid-cols-3"
            : "space-y-3"
        }
      >
        {view === "board"
          ? columns.map((column) => {
              const cards = data.cards.filter(
                (c) =>
                  (groupBy === "status" ? c.status_id : (c.group_id ?? "")) ===
                  column.id,
              );
              return (
                <section
                  key={column.id}
                  className="min-w-0 space-y-3 rounded-2xl border bg-muted/30 p-3"
                >
                  <h2 className="flex items-center gap-2 p-1 font-medium">
                    <ItemIcon
                      icon={
                        ("icon" in column ? column.icon : undefined) ?? "folder"
                      }
                      color={column.color}
                    />
                    {column.name}
                    <span className="ml-auto text-sm text-muted-foreground">
                      {cards.length}
                    </span>
                  </h2>
                  {cards.map(renderCard)}
                  {!cards.length && (
                    <p className="p-4 text-sm text-muted-foreground">
                      No cards on this page.
                    </p>
                  )}
                </section>
              );
            })
          : data.cards.map(renderCard)}
      </div>
      <FileViewer
        file={file}
        files={data.attachments.flatMap((a) => (a.file ? [a.file] : []))}
        open={!!file}
        onOpenChange={(open) => {
          if (!open) setFile(null);
        }}
        onFileChange={setFile}
      />
    </>
  );
}
