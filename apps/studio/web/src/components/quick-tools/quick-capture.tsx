"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { Button } from "@jayantgoyal/web-ui/button";
import { QuickToolHeaderActions } from "@jayantgoyal/web-ui/application-quick-tools";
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
import { PendingIndicator } from "@jayantgoyal/web-ui/pending-indicator";
import { SelectField } from "@jayantgoyal/web-ui/select-field";
import { Textarea } from "@jayantgoyal/web-ui/textarea";
import { toast } from "@jayantgoyal/web-ui/sonner";
import { loadBoard, saveBoard } from "@/lib/scratchpad/client";
import type { BoardData } from "@/lib/scratchpad/types";
import { QuickCreateBoard } from "./create-board";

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
  const router = useRouter();
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [creatingBoard, setCreatingBoard] = useState(false);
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
        if (!controller.signal.aborted) {
          setData(undefined);
          setStatus("");
          setError("Could not load your boards.");
        }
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
      const href = `/scratchpad?${new URLSearchParams({ board: data.boardId, card: result.id })}`;
      toast.success("Card saved.", {
        action: { label: "View card", onClick: () => router.push(href) },
      });
      setTitle("");
      setContent("");
      setPageLink("");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not save the card.",
      );
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  if (creatingBoard)
    return (
      <QuickCreateBoard
        onCancel={() => setCreatingBoard(false)}
        onCreated={(id) => {
          setData(undefined);
          setError("");
          setLoading(true);
          setStatus("");
          setBoard(id);
          setCreatingBoard(false);
        }}
      />
    );

  if (!data && loading)
    return <PendingIndicator label="Loading boards" className="min-h-24" />;
  if (!data)
    return (
      <div className="space-y-2">
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
        <QuickToolHeaderActions>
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
        </QuickToolHeaderActions>
      </div>
    );
  const boardAction = (
    <QuickToolHeaderActions>
      <Button
        size="sm"
        variant="outline"
        disabled={saving || loading}
        onClick={() => setCreatingBoard(true)}
      >
        Add board
      </Button>
    </QuickToolHeaderActions>
  );

  if (!data.boards.length)
    return (
      <>
        {boardAction}
        <p className="text-sm text-muted-foreground">
          No boards yet. Add a board to start saving cards.
        </p>
      </>
    );

  return (
    <form className="space-y-3" onSubmit={save}>
      {boardAction}
      <fieldset disabled={saving} className="min-w-0 space-y-3">
        <div className="space-y-1">
          <span className="text-sm font-medium">Board</span>
          <SelectField
            aria-label="Board"
            value={board || data.boardId || ""}
            onValueChange={(id) => {
              setBoard(id);
              setData(undefined);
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
            {!status && <option value="">Choose a status</option>}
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
    </form>
  );
}
