"use client";
import { useState } from "react";
import { Input } from "@jayantgoyal/web-ui/input";
import { Label } from "@jayantgoyal/web-ui/label";
import { ItemIcon } from "@/components/workspace/appearance-picker";
import type { BoardCard, BoardData } from "@/lib/scratchpad/types";
export function CardDetails({
  data,
  card,
  timeZone,
}: {
  data: BoardData;
  card?: BoardCard;
  timeZone?: string;
}) {
  const [date, setDate] = useState(card?.due_date ?? "");
  const [time, setTime] = useState(card?.due_time?.slice(0, 5) ?? "");
  const [zone] = useState(
    card?.due_timezone ??
      timeZone ??
      Intl.DateTimeFormat().resolvedOptions().timeZone,
  );
  const [tags, setTags] = useState(() =>
    data.cardTags.filter((t) => t.entry_id === card?.id).map((t) => t.tag_id),
  );
  return (
    <>
      <fieldset className="space-y-3 rounded-2xl border bg-muted/20 p-4">
        <legend className="px-1 text-sm font-medium">
          Tags (optional, up to 20)
        </legend>
        <div className="flex flex-wrap gap-2">
          {data.tags.map((tag) => (
            <label
              key={tag.id}
              className="flex min-h-11 min-w-0 max-w-full cursor-pointer items-center gap-2 rounded-xl border bg-background px-3 py-2 text-sm"
            >
              <input
                name="tags"
                value={tag.id}
                type="checkbox"
                checked={tags.includes(tag.id)}
                disabled={!tags.includes(tag.id) && tags.length >= 20}
                onChange={(e) =>
                  setTags(
                    e.target.checked
                      ? [...tags, tag.id]
                      : tags.filter((id) => id !== tag.id),
                  )
                }
                className="size-4 accent-primary"
              />
              <ItemIcon icon={tag.icon ?? "folder"} color={tag.color} />
              <span className="min-w-0 break-words">{tag.name}</span>
            </label>
          ))}
        </div>
        {!data.tags.length && (
          <p className="text-sm text-muted-foreground">
            Create tags in Scratchpad Settings to label your cards.
          </p>
        )}
      </fieldset>
      <section className="space-y-3 rounded-2xl border bg-muted/20 p-4">
        <h3 className="text-sm font-medium">Due date & time (optional)</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="min-w-0 space-y-2">
            <Label htmlFor="card-due-date">Due date</Label>
            <Input
              id="card-due-date"
              name="due_date"
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                if (!e.target.value) setTime("");
              }}
              className="min-w-0"
            />
          </div>
          <div className="min-w-0 space-y-2">
            <Label htmlFor="card-due-time">Time</Label>
            <Input
              id="card-due-time"
              name="due_time"
              type="time"
              value={time}
              disabled={!date}
              onChange={(e) => setTime(e.target.value)}
              className="min-w-0"
            />
          </div>
        </div>
        <input type="hidden" name="due_timezone" value={zone} />
        <p className="text-xs leading-5 text-muted-foreground">
          {date
            ? `Time is optional. Due times use ${zone}.`
            : "Choose a date to optionally add a time."}{" "}
          Set your default time zone in Settings.
        </p>
      </section>
    </>
  );
}
