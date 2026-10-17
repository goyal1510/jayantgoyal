"use client";

import { SelectField } from "@jayantgoyal/web-ui/select-field";
import { useState } from "react";
import { Button } from "@jayantgoyal/web-ui/button";
import { Label } from "@jayantgoyal/web-ui/label";
import { ItemIcon } from "@/components/workspace/appearance-picker";
import type {
  BoardData,
  Board,
  BoardColumn,
  BoardPreferences,
} from "@/lib/scratchpad/types";
import type { StructureSelection } from "./structure-dialog";
export function BoardSettings({
  data,
  prefs,
  busy,
  onEdit,
  onDelete,
  onPreference,
}: {
  data: BoardData;
  prefs: BoardPreferences;
  busy: boolean;
  onEdit: (selection: StructureSelection) => void;
  onDelete: (
    type: "board" | "status" | "tag",
    item: Board | BoardColumn,
  ) => void;
  onPreference: (prefs: BoardPreferences) => void;
}) {
  const board = data.boards.find((b) => b.id === data.boardId);
  const [zones] = useState(() =>
    [
      ...new Set([
        "UTC",
        Intl.DateTimeFormat().resolvedOptions().timeZone,
        ...Intl.supportedValuesOf("timeZone"),
      ]),
    ].sort(),
  );
  return (
    <div className="space-y-6">
      <section className="grid gap-5 rounded-[1.75rem] border border-border/80 bg-card p-5 sm:p-6 lg:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <Label htmlFor="settings-board">Board to manage</Label>
          <SelectField
            id="settings-board"
            value={data.boardId ?? ""}
            disabled={busy}
            className="h-12 w-full min-w-0 rounded-xl border border-input bg-background px-3 text-sm"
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
        <div className="min-w-0 space-y-2">
          <Label htmlFor="settings-timezone">
            Default time zone for due times
          </Label>
          <SelectField
            searchable
            id="settings-timezone"
            disabled={busy}
            value={
              prefs.time_zone ??
              Intl.DateTimeFormat().resolvedOptions().timeZone
            }
            onValueChange={(value) => onPreference({ time_zone: value })}
            className="h-12 w-full min-w-0 rounded-xl border border-input bg-background px-3 text-sm"
          >
            {zones.map((zone) => (
              <option key={zone} value={zone}>
                {zone}
              </option>
            ))}
          </SelectField>
          <p className="text-xs leading-5 text-muted-foreground">
            Saved to your account for new deadlines. Existing cards keep their
            time zone.
          </p>
        </div>
      </section>
      {board && (
        <section className="flex flex-wrap items-center gap-3 rounded-[1.75rem] border border-border/80 bg-card p-5 sm:p-6">
          <div className="min-w-0 flex-1">
            <h2 className="break-words text-lg font-semibold">{board.name}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Statuses and tags below belong to this board.
            </p>
          </div>
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => onEdit({ type: "board", item: board })}
          >
            Rename board
          </Button>
          {!board.is_default && (
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => onDelete("board", board)}
            >
              Delete board
            </Button>
          )}
        </section>
      )}
      {data.boardId && (
        <div className="grid items-start gap-6 xl:grid-cols-2">
          {(["status", "tag"] as const).map((type) => (
            <section
              key={type}
              className="min-w-0 space-y-4 rounded-[1.75rem] border border-border/80 bg-card p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-semibold">
                  {type === "status" ? "Statuses" : "Tags"}
                </h2>
                <Button
                  variant="outline"
                  disabled={busy}
                  onClick={() => onEdit({ type })}
                >
                  Add {type}
                </Button>
              </div>
              <p className="text-sm leading-6 text-muted-foreground">
                {type === "status"
                  ? "Each status is a board column. Every card has one status; display order controls the columns."
                  : "Apply several tags to a card. Removing a tag removes its labels from cards and keeps the cards."}
              </p>
              <ul className="divide-y">
                {(type === "status" ? data.statuses : data.tags).map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center gap-2 py-3"
                  >
                    <ItemIcon icon={item.icon ?? "folder"} color={item.color} />
                    <span className="min-w-0 flex-1 break-words text-sm font-medium">
                      {item.name}
                      <span className="block text-xs font-normal text-muted-foreground">
                        Order {item.position}
                      </span>
                    </span>
                    <Button
                      variant="ghost"
                      disabled={busy}
                      onClick={() => onEdit({ type, item })}
                    >
                      Edit<span className="sr-only"> {item.name}</span>
                    </Button>
                    <Button
                      variant="ghost"
                      disabled={
                        busy ||
                        (type === "status" && data.statuses.length === 1)
                      }
                      onClick={() => onDelete(type, item)}
                    >
                      Delete<span className="sr-only"> {item.name}</span>
                    </Button>
                  </li>
                ))}
              </ul>
              {type === "tag" && !data.tags.length && (
                <p className="rounded-xl border border-dashed p-5 text-sm text-muted-foreground">
                  Add tags such as Personal, Learning or Urgent.
                </p>
              )}
              {type === "status" && (
                <p className="text-xs leading-5 text-muted-foreground">
                  Keep at least one status. Move cards to another status before
                  deleting their current status.
                </p>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
