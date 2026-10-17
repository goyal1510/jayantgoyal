"use client";

import { SelectField } from "@jayantgoyal/web-ui/select-field";
import { useDraggable } from "@dnd-kit/core";
import {
  GripVertical,
  MoreHorizontal,
  Link2,
  FileText,
  CalendarClock,
  Code2,
} from "lucide-react";
import { Button } from "@jayantgoyal/web-ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@jayantgoyal/web-ui/dropdown-menu";
import { formatDue } from "@/lib/scratchpad/due";
import { ItemIcon } from "@/components/workspace/appearance-picker";
import type { DirectoryListingItem } from "@/lib/file-manager/types";
import type { BoardCard, BoardData } from "@/lib/scratchpad/types";
export interface CardActions {
  onEdit: (card: BoardCard) => void;
  onMove: (card: BoardCard, status: string) => void;
  onArchive: (card: BoardCard) => void;
  onDelete: (card: BoardCard) => void;
}
export function CardTile({
  card,
  data,
  draggable,
  busy,
  onFile,
  onEdit,
  onMove,
  onArchive,
  onDelete,
}: CardActions & {
  card: BoardCard;
  data: BoardData;
  draggable: boolean;
  busy: boolean;
  onFile: (file: DirectoryListingItem) => void;
}) {
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, isDragging } =
    useDraggable({ id: card.id, disabled: busy || !draggable, data: { card } });
  const tags = data.tags.filter((t) =>
    data.cardTags.some((ct) => ct.entry_id === card.id && ct.tag_id === t.id),
  );
  const status = data.statuses.find((s) => s.id === card.status_id);

  const links = data.links.filter((l) => l.entry_id === card.id);
  const attachments = data.attachments.filter((a) => a.entry_id === card.id);
  return (
    <article
      ref={setNodeRef}
      aria-label={card.title}
      className={`min-w-0 space-y-3 rounded-2xl border border-border/80 bg-card p-4 shadow-sm transition-shadow hover:shadow-md ${isDragging ? "opacity-35" : ""}`}
    >
      <div className="flex items-start gap-2">
        {draggable && (
          <Button
            ref={setActivatorNodeRef}
            {...attributes}
            {...listeners}
            aria-label={`Drag ${card.title}`}
            variant="ghost"
            size="icon"
            disabled={busy}
            className="-ml-2 -mt-1 size-11 shrink-0 touch-none cursor-grab active:cursor-grabbing"
          >
            <GripVertical className="size-4" />
          </Button>
        )}
        <button
          onClick={() => onEdit(card)}
          disabled={busy}
          className="min-h-11 min-w-0 flex-1 break-words text-left font-semibold leading-6 hover:underline focus-visible:rounded focus-visible:outline-2"
        >
          {card.title}
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              disabled={busy}
              aria-label={`Actions for ${card.title}`}
              className="-mr-2 -mt-1 size-11 shrink-0"
            >
              <MoreHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => onEdit(card)}>
              Edit card
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onArchive(card)}>
              {card.archived ? "Unarchive" : "Archive"}
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => onDelete(card)}
              className="text-destructive"
            >
              Delete card
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {card.content && (
        <p
          className={`line-clamp-4 whitespace-pre-wrap break-words text-sm leading-6 text-muted-foreground ${card.entry_type === "code" ? "rounded-lg bg-muted/50 p-3 font-mono" : ""}`}
        >
          {card.content.slice(0, 260)}
          {card.content.length > 260 && "…"}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        {!draggable && status && (
          <span className="rounded-lg bg-muted px-2 py-1">{status.name}</span>
        )}
        {tags.map((tag) => (
          <span
            key={tag.id}
            className="inline-flex max-w-full items-center gap-1 rounded-lg bg-muted/60 px-2 py-1"
          >
            <ItemIcon icon={tag.icon ?? "folder"} color={tag.color} />
            <span className="min-w-0 break-words">{tag.name}</span>
          </span>
        ))}
        <span className="inline-flex items-center gap-1">
          {card.entry_type === "code" ? (
            <Code2 className="size-3.5" />
          ) : (
            <FileText className="size-3.5" />
          )}
          {card.entry_type === "code" ? (card.language ?? "Code") : "Note"}
        </span>
      </div>
      {card.due_date && (
        <p className="flex items-start gap-2 break-words text-xs leading-5 text-muted-foreground">
          <CalendarClock
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <span>
            Due {formatDue(card.due_date, card.due_time, card.due_timezone)}
          </span>
        </p>
      )}
      {links.length > 0 && (
        <div className="space-y-1">
          {links.slice(0, 2).map((l) => (
            <a
              key={l.url}
              href={l.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 items-center gap-2 text-sm underline underline-offset-4"
            >
              <Link2 className="size-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{l.url}</span>
            </a>
          ))}
          {links.length > 2 && (
            <button
              className="min-h-11 text-sm underline"
              onClick={() => onEdit(card)}
            >
              View all {links.length} links
            </button>
          )}
        </div>
      )}
      {attachments.length > 0 && (
        <div className="space-y-2">
          {attachments.slice(0, 3).map((a) =>
            a.file ? (
              <Button
                key={a.file_id}
                variant="outline"
                className="h-auto min-h-11 w-full justify-start whitespace-normal rounded-xl text-left text-sm"
                onClick={() => onFile(a.file!)}
              >
                <FileText className="size-4 shrink-0" aria-hidden="true" />
                <span className="min-w-0 break-all">
                  {a.file.display_name ?? a.file.file_name}
                </span>
              </Button>
            ) : (
              <p key={a.file_id} className="text-xs text-muted-foreground">
                File unavailable. Restore it in File Manager.
              </p>
            ),
          )}
          {attachments.length > 3 && (
            <button
              className="min-h-11 text-sm underline"
              onClick={() => onEdit(card)}
            >
              View all {attachments.length} attachments
            </button>
          )}
        </div>
      )}
      <SelectField
        aria-label={`Status for ${card.title}`}
        value={card.status_id}
        disabled={busy}
        className="min-h-11 w-full min-w-0 rounded-xl border border-border/70 bg-background px-3 text-sm"
        onValueChange={(value) => onMove(card, value)}
      >
        {data.statuses.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </SelectField>
    </article>
  );
}
