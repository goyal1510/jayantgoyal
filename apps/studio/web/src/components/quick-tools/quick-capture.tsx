"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { Button } from "@jayantgoyal/web-ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@jayantgoyal/web-ui/dropdown-menu";
import { Input } from "@jayantgoyal/web-ui/input";
import { SelectField } from "@jayantgoyal/web-ui/select-field";
import { Textarea } from "@jayantgoyal/web-ui/textarea";
import { loadBoard, saveBoard } from "@/lib/scratchpad/client";
import type { BoardData } from "@/lib/scratchpad/types";

export function QuickCapture({
  attachment,
}: {
  attachment?: { id: string; name: string };
}) {
  const pathname = usePathname();
  const [data, setData] = useState<BoardData>();
  const [board, setBoard] = useState("");
  const [status, setStatus] = useState("");
  const [kind, setKind] = useState("text");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [pageLink, setPageLink] = useState("");
  const [error, setError] = useState("");
  const [savedHref, setSavedHref] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ settings: "1" });
    if (board) params.set("board", board);
    void loadBoard(params, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setData(result);
        setStatus(result.statuses[0]?.id ?? "");
      })
      .catch(() => {
        if (!controller.signal.aborted) setError("Could not load your boards.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [board, refresh]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      pending.current ||
      loading ||
      !data?.boardId ||
      !status ||
      !title.trim()
    )
      return;
    pending.current = true;
    setSaving(true);
    setError("");
    setSavedHref("");
    try {
      const result = await saveBoard("card.save", {
        board_id: data.boardId,
        status_id: status,
        title: title.trim(),
        content,
        entry_type: kind,
        links: pageLink ? [pageLink] : [],
        files: attachment ? [attachment.id] : [],
        tags: [],
      });
      if (!result.id) throw new Error("Could not confirm the saved card.");
      setSavedHref(
        `/scratchpad?${new URLSearchParams({ board: data.boardId, card: result.id })}`,
      );
      setTitle("");
      setContent("");
      setPageLink("");
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Could not save the card.",
      );
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  if (!data && loading)
    return (
      <p role="status" className="text-sm">
        Loading boards…
      </p>
    );
  if (!data)
    return (
      <div className="space-y-2">
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setError("");
            setLoading(true);
            setRefresh((count) => count + 1);
          }}
        >
          Retry
        </Button>
      </div>
    );
  if (!data.boards.length)
    return (
      <Link className="text-sm underline" href="/scratchpad/settings">
        Create a board to start capturing cards
      </Link>
    );

  return (
    <form className="space-y-3" onSubmit={save}>
      <fieldset disabled={saving} className="min-w-0 space-y-3">
        <div className="space-y-1">
          <span className="text-sm font-medium">Board</span>
          <SelectField
            aria-label="Board"
            value={board || data.boardId || ""}
            onValueChange={(id) => {
              setBoard(id);
              setStatus("");
              setLoading(true);
              setError("");
            }}
          >
            {data.boards.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </SelectField>
        </div>
        <div className="space-y-1">
          <span className="text-sm font-medium">Status</span>
          <SelectField
            aria-label="Status"
            value={status}
            disabled={loading || !data.statuses.length}
            onValueChange={setStatus}
          >
            {!status && (
              <option value="">
                {loading ? "Loading statuses…" : "Choose a status"}
              </option>
            )}
            {data.statuses.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </SelectField>
        </div>
        <label className="block space-y-1 text-sm font-medium">
          <span>Title</span>
          <Input
            value={title}
            maxLength={140}
            required
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>
        <label className="block space-y-1 text-sm font-medium">
          <span>Details</span>
          <Textarea
            value={content}
            rows={4}
            maxLength={100000}
            onChange={(event) => setContent(event.target.value)}
            className={kind === "code" ? "font-mono" : undefined}
          />
        </label>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              className="w-full justify-between"
            >
              {kind === "code" ? "Code snippet" : "Note or task"}
              <ChevronDown aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            className="w-[var(--radix-dropdown-menu-trigger-width)]"
          >
            <DropdownMenuRadioGroup value={kind} onValueChange={setKind}>
              <DropdownMenuRadioItem value="text">
                Note or task
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="code">
                Code snippet
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem
              checked={Boolean(pageLink)}
              onCheckedChange={(checked) => {
                setPageLink(
                  checked ? new URL(pathname, window.location.origin).href : "",
                );
                if (checked && !title.trim())
                  setTitle(
                    document
                      .querySelector("h1")
                      ?.textContent?.trim()
                      .slice(0, 140) ?? "",
                  );
              }}
            >
              Capture this page
            </DropdownMenuCheckboxItem>
          </DropdownMenuContent>
        </DropdownMenu>
        {pageLink && (
          <p className="break-all text-xs text-muted-foreground">{pageLink}</p>
        )}
        {attachment && (
          <p className="break-all text-sm">Attached: {attachment.name}</p>
        )}
      </fieldset>
      <Button
        type="submit"
        className="w-full"
        disabled={saving || loading || !status || !title.trim()}
      >
        {saving ? "Saving…" : "Save card"}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {savedHref && (
        <p role="status" className="text-sm">
          Card saved.{" "}
          <Link href={savedHref} className="underline">
            View card
          </Link>
        </p>
      )}
    </form>
  );
}
