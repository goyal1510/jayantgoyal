"use client";

import { DateField } from "@jayantgoyal/web-ui/date-field";
import { Checkbox } from "@jayantgoyal/web-ui/checkbox";
import { useState } from "react";
import { SearchField } from "@/components/workspace/search-field";
import { Input } from "@jayantgoyal/web-ui/input";
import { Label } from "@jayantgoyal/web-ui/label";
import { ItemIcon } from "@/components/workspace/appearance-picker";
import type { BoardCard, BoardData } from "@/lib/scratchpad/types";
export function CardDetails({
  data,
  card,
  timeZone,
  onDraftChange,
  visibleSection,
}: {
  data: BoardData;
  card?: BoardCard;
  timeZone?: string;
  onDraftChange: () => void;
  visibleSection?: "tags" | "due";
}) {
  const [tagSearch, setTagSearch] = useState("");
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
      <fieldset
        hidden={visibleSection === "due"}
        className="space-y-3 rounded-lg border bg-muted/20 p-4"
      >
        <legend className="px-1 text-sm font-medium">
          Tags (optional, up to 20)
        </legend>
        {data.tags.length > 0 && (
          <div className="space-y-2">
            <Label htmlFor="card-tag-search">Search tags</Label>
            <SearchField
              id="card-tag-search"
              value={tagSearch}
              onChange={(event) => setTagSearch(event.target.value)}
              placeholder="Find a tag"
            />
            <p className="text-xs text-muted-foreground">
              {tags.length} / 20 selected. Selected tags stay visible.
            </p>
          </div>
        )}
        <div className="flex max-h-48 flex-wrap gap-2 overflow-y-auto">
          {data.tags.map((tag) => (
            <label
              key={tag.id}
              hidden={
                !tags.includes(tag.id) &&
                !tag.name.toLowerCase().includes(tagSearch.toLowerCase())
              }
              className={`${!tags.includes(tag.id) && !tag.name.toLowerCase().includes(tagSearch.toLowerCase()) ? "hidden" : "flex"} min-h-11 min-w-0 max-w-full cursor-pointer items-center gap-2 rounded-xl border bg-background px-3 py-2 text-sm`}
            >
              <Checkbox
                name="tags"
                value={tag.id}
                checked={tags.includes(tag.id)}
                disabled={!tags.includes(tag.id) && tags.length >= 20}
                onCheckedChange={(checked) => {
                  onDraftChange();
                  setTags(
                    checked === true
                      ? [...tags, tag.id]
                      : tags.filter((id) => id !== tag.id),
                  );
                }}
                className="size-4 accent-primary"
              />
              <ItemIcon icon={tag.icon ?? "folder"} color={tag.color} />
              <span className="min-w-0 break-words">{tag.name}</span>
            </label>
          ))}
        </div>
        {data.tags.length > 0 &&
          !data.tags.some(
            (tag) =>
              tags.includes(tag.id) ||
              tag.name.toLowerCase().includes(tagSearch.toLowerCase()),
          ) && (
            <p role="status" className="text-sm text-muted-foreground">
              No matching tags.
            </p>
          )}
        {!data.tags.length && (
          <p className="text-sm text-muted-foreground">
            Create tags in Scratchpad Settings to label your cards.
          </p>
        )}
      </fieldset>
      <section
        hidden={visibleSection === "tags"}
        className="space-y-3 rounded-lg border bg-muted/20 p-4"
      >
        <h3 className="text-sm font-medium">Due Date & Time (Optional)</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="min-w-0 space-y-2">
            <Label htmlFor="card-due-date">Due date</Label>
            <DateField
              id="card-due-date"
              name="due_date"
              type="date"
              value={date}
              onValueChange={(value) => {
                setDate(value);
                onDraftChange();
                if (!value) setTime("");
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
              onChange={(e) => {
                setTime(e.target.value);
                onDraftChange();
              }}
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
