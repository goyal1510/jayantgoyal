"use client";
import { useRef, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  pointerWithin,
  useDroppable,
  useSensor,
  useSensors,
  type KeyboardCoordinateGetter,
} from "@dnd-kit/core";
import { Plus } from "lucide-react";
import { Button } from "@jayantgoyal/web-ui/button";
import { ItemIcon } from "@/components/workspace/appearance-picker";
import { FileViewer } from "@/components/file-manager/file-viewer";
import type { DirectoryListingItem } from "@/lib/file-manager/types";
import type { BoardCard, BoardColumn, BoardData } from "@/lib/scratchpad/types";
import { CardTile, type CardActions } from "./card-tile";

const laneTints: Record<string, string> = {
  sage: "bg-emerald-50 dark:bg-emerald-950/30",
  blue: "bg-blue-50 dark:bg-blue-950/30",
  lavender: "bg-violet-50 dark:bg-violet-950/30",
  rose: "bg-rose-50 dark:bg-rose-950/30",
  amber: "bg-amber-50 dark:bg-amber-950/30",
};

/** Arrow keys target whole lanes, including empty lanes and lanes outside the scroll viewport. */
const columnKeyboardCoordinates: KeyboardCoordinateGetter = (
  event,
  { context, currentCoordinates },
) => {
  const direction = ["ArrowRight", "ArrowDown"].includes(event.code)
    ? 1
    : ["ArrowLeft", "ArrowUp"].includes(event.code)
      ? -1
      : 0;
  if (!direction) return;
  event.preventDefault();
  const containers = context.droppableContainers.getEnabled();
  const activeCard = context.active?.data.current?.card as
    | BoardCard
    | undefined;
  const source = containers.findIndex((c) => c.id === context.over?.id);
  const initial = containers.findIndex((c) =>
    c.data.current?.cards?.some(
      (card: BoardCard) => card.id === activeCard?.id,
    ),
  );
  const next = containers[(source < 0 ? initial : source) + direction];
  const target = next && context.droppableRects.get(next.id);
  const current = context.collisionRect;
  if (target && current)
    return {
      x:
        currentCoordinates.x +
        target.left +
        target.width / 2 -
        (current.left + current.width / 2),
      y:
        currentCoordinates.y +
        target.top +
        Math.min(100, target.height / 2) -
        (current.top + current.height / 2),
    };
};
function BoardLane({
  column,
  cards,
  disabled,
  onCreate,
  children,
}: {
  column: BoardColumn;
  cards: BoardCard[];
  disabled: boolean;
  onCreate: () => void;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
    disabled,
    data: { cards, name: column.name },
  });
  return (
    <section
      ref={setNodeRef}
      aria-label={`${column.name} column`}
      className={`min-h-80 min-w-0 w-[calc(100%_-_1rem)] shrink-0 sm:w-auto sm:min-w-[280px] sm:flex-1 snap-start space-y-3 rounded-xl p-0 transition-colors ${isOver ? "border-primary bg-primary/10 ring-2 ring-primary/30" : "border-transparent bg-transparent"}`}
    >
      <h2
        className={`flex min-h-14 items-center gap-2 rounded-t-xl px-3 text-sm font-semibold ${laneTints[column.color] ?? "bg-muted/60"}`}
      >
        <ItemIcon icon={column.icon ?? "folder"} color={column.color} />
        <span className="min-w-0 break-words">{column.name}</span>
        <span className="ml-auto rounded-full bg-background px-2 py-1 text-xs tabular-nums text-muted-foreground">
          {cards.length}
        </span>
      </h2>
      <div className="min-h-32 space-y-3">
        {children}
        {!cards.length && (
          <p className="rounded-xl border border-dashed p-5 text-center text-sm leading-6 text-muted-foreground">
            Drop a card here or add something new.
          </p>
        )}
      </div>
      <Button
        variant="ghost"
        className="min-h-11 w-full justify-start rounded-xl"
        disabled={disabled}
        onClick={onCreate}
      >
        <Plus className="size-4" aria-hidden="true" />
        Add card<span className="sr-only"> to {column.name}</span>
      </Button>
    </section>
  );
}
export function BoardCards({
  data,
  view,
  busy,
  onEdit,
  onMove,
  onArchive,
  onDelete,
  onCreate,
}: CardActions & {
  data: BoardData;
  view: "board" | "list";
  busy: boolean;
  onCreate: (status?: string) => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const [selectedColumn, setSelectedColumn] = useState(0);
  const [file, setFile] = useState<DirectoryListingItem | null>(null);
  const [active, setActive] = useState<BoardCard | null>(null);
  const columns = data.statuses;
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 180, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, { coordinateGetter: columnKeyboardCoordinates }),
  );
  const cardTile = (card: BoardCard) => (
    <CardTile
      key={card.id}
      card={card}
      data={data}
      draggable={view === "board"}
      busy={busy}
      onEdit={onEdit}
      onMove={onMove}
      onArchive={onArchive}
      onDelete={onDelete}
      onFile={setFile}
    />
  );
  return (
    <>
      {view === "board" && columns.length > 0 && (
        <label
          htmlFor="scratchpad-column"
          className="flex items-center gap-2 text-sm sm:hidden"
        >
          Column
          <select
            id="scratchpad-column"
            className="h-11 min-w-0 flex-1 rounded-lg border bg-background px-3 text-base"
            value={Math.min(selectedColumn, columns.length - 1)}
            onChange={(event) => {
              const index = Number(event.target.value);
              setSelectedColumn(index);
              const lane = scroller.current?.firstElementChild?.children.item(
                index,
              ) as HTMLElement | null;
              if (lane)
                scroller.current?.scrollTo({
                  left: lane.offsetLeft,
                  behavior: "smooth",
                });
            }}
          >
            {columns.map((column, index) => (
              <option key={column.id} value={index}>
                {column.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <DndContext
        sensors={sensors}
        collisionDetection={(args) =>
          args.pointerCoordinates ? pointerWithin(args) : closestCenter(args)
        }
        accessibility={{
          screenReaderInstructions: {
            draggable:
              "Press Space to pick up a card. Use arrow keys to choose a column, Space to drop, or Escape to cancel.",
          },
          announcements: {
            onDragStart: ({ active }) =>
              `Picked up ${data.cards.find((c) => c.id === active.id)?.title ?? "card"}.`,
            onDragOver: ({ over }) =>
              over
                ? `Over ${over.data.current?.name} column.`
                : "Outside the board.",
            onDragEnd: ({ over }) =>
              over
                ? `Dropped in ${over.data.current?.name}. Saving change.`
                : "Move cancelled.",
            onDragCancel: () => "Move cancelled.",
          },
        }}
        onDragStart={({ active }) =>
          setActive(data.cards.find((c) => c.id === active.id) ?? null)
        }
        onDragCancel={() => setActive(null)}
        onDragEnd={({ over }) => {
          const card = active;
          setActive(null);
          if (!card || !over || busy) return;
          const destination = columns.find((c) => c.id === over.id);
          if (!destination) return;
          if (destination.id !== card.status_id) onMove(card, destination.id);
        }}
      >
        {view === "board" ? (
          <div
            ref={scroller}
            onScroll={(event) => {
              const lanes = event.currentTarget.firstElementChild?.children;
              if (!lanes?.length) return;
              const left = event.currentTarget.scrollLeft;
              let closest = 0;
              for (let index = 1; index < lanes.length; index++) {
                if (
                  Math.abs((lanes[index] as HTMLElement).offsetLeft - left) <
                  Math.abs((lanes[closest] as HTMLElement).offsetLeft - left)
                )
                  closest = index;
              }
              setSelectedColumn(closest);
            }}
            role="region"
            aria-label="Kanban board, scroll horizontally for more columns"
            tabIndex={0}
            className="relative min-w-0 max-w-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-2xl pb-4 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <div className="flex min-h-96 items-start gap-3 sm:gap-4">
              {columns.map((column) => {
                const cards = data.cards.filter(
                  (c) => c.status_id === column.id,
                );
                return (
                  <BoardLane
                    key={column.id}
                    column={column}
                    cards={cards}
                    disabled={busy}
                    onCreate={() => onCreate(column.id)}
                  >
                    {cards.map(cardTile)}
                  </BoardLane>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {data.cards.map(cardTile)}
            {!data.cards.length && (
              <p className="rounded-2xl border border-dashed p-8 text-muted-foreground">
                No cards match this view.
              </p>
            )}
          </div>
        )}
        <DragOverlay dropAnimation={null}>
          {active && (
            <div className="rounded-2xl border border-primary/40 bg-card p-5 font-semibold shadow-xl">
              {active.title}
            </div>
          )}
        </DragOverlay>
      </DndContext>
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
