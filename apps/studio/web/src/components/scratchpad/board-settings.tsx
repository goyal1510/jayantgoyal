"use client";
import { Button } from "@jayantgoyal/web-ui/button";
import type { BoardData, Board, BoardColumn } from "@/lib/scratchpad/types";
import type { StructureSelection } from "./structure-dialog";
export function BoardSettings({
  data,
  busy,
  onEdit,
  onDelete,
}: {
  data: BoardData;
  busy: boolean;
  onEdit: (selection: StructureSelection) => void;
  onDelete: (
    type: "board" | "status" | "group",
    item: Board | BoardColumn,
  ) => void;
}) {
  const board = data.boards.find((b) => b.id === data.boardId);
  return (
    <section className="space-y-5 rounded-xl border p-4">
      <h2 className="text-lg font-medium">Board settings</h2>
      {board && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex-1">{board.name}</span>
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
        </div>
      )}
      {(["status", "group"] as const).map((type) => (
        <div key={type} className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-medium">
              {type === "status" ? "Statuses" : "Groups"}
            </h3>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => onEdit({ type })}
            >
              Add {type}
            </Button>
          </div>
          <ul className="divide-y">
            {(type === "status" ? data.statuses : data.groups).map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center gap-2 py-2"
              >
                <span className="flex-1 break-words">
                  {item.name}{" "}
                  <span className="text-xs text-muted-foreground">
                    · order {item.position}
                  </span>
                </span>
                <Button
                  variant="ghost"
                  disabled={busy}
                  onClick={() => onEdit({ type, item })}
                >
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  disabled={
                    busy || (type === "status" && data.statuses.length === 1)
                  }
                  onClick={() => onDelete(type, item)}
                >
                  Delete
                </Button>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <p className="text-sm text-muted-foreground">
        Move cards out of a status or group before deleting it. Keep at least
        one status. Deleting a board removes its cards; your File Manager
        documents remain.
      </p>
    </section>
  );
}
