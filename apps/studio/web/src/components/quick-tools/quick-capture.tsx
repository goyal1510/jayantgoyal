"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, RefreshCw } from "lucide-react";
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
import {
  loadBoard,
  saveBoard,
  ScratchpadLoadError,
} from "@/lib/scratchpad/client";
import type { BoardData } from "@/lib/scratchpad/types";
import { QuickCreateBoard } from "./create-board";
import { QuickToolPanelState } from "./panel-state";
import { QuickToolSignIn } from "./sign-in";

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
  const [error, setError] = useState<ScratchpadLoadError | null>(null);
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
        setError(null);
        setStatus(result.statuses[0]?.id ?? "");
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setData(undefined);
          setStatus("");
          setError(
            error instanceof ScratchpadLoadError
              ? error
              : new ScratchpadLoadError(
                  503,
                  "Boards are temporarily unavailable. Please try again.",
                ),
          );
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
          setError(null);
          setLoading(true);
          setStatus("");
          setBoard(id);
          setCreatingBoard(false);
        }}
      />
    );

  if (error?.status === 401)
    return (
      <QuickToolSignIn>Sign in again to access your boards.</QuickToolSignIn>
    );

  const accessDenied = error?.status === 403;
  const boardAction = (
    <QuickToolHeaderActions>
      <Button
        size="sm"
        variant="outline"
        disabled={saving || accessDenied}
        title={
          accessDenied
            ? "Studio access is required to create a board"
            : undefined
        }
        onClick={() => setCreatingBoard(true)}
      >
        Add board
      </Button>
    </QuickToolHeaderActions>
  );

  if (!data)
    return (
      <>
        {boardAction}
        {loading ? (
          <PendingIndicator label="Loading boards" className="min-h-44" />
        ) : (
          <>
            <QuickToolHeaderActions>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label="Retry loading boards"
                title="Retry loading boards"
                onClick={() => {
                  setError(null);
                  setLoading(true);
                  setRefresh((count) => count + 1);
                }}
              >
                <RefreshCw aria-hidden="true" />
              </Button>
            </QuickToolHeaderActions>
            <QuickToolPanelState
              alert
              title={accessDenied ? "Access Required" : "Boards Unavailable"}
              description={
                error?.message ??
                "Boards are temporarily unavailable. Please try again."
              }
            />
          </>
        )}
      </>
    );

  if (!data.boards.length)
    return (
      <>
        {boardAction}
        <QuickToolPanelState
          title="No Boards Yet"
          description="Add a board using the action above to start saving cards."
        />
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
              setError(null);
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
