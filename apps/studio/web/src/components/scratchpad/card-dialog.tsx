"use client";

import { toast } from "@jayantgoyal/web-ui/sonner";

import { SelectField } from "@jayantgoyal/web-ui/select-field";
import {
  CalendarDays,
  Layers,
  Tag,
  Paperclip,
  MoreHorizontal,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@jayantgoyal/web-ui/dropdown-menu";
import { useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@jayantgoyal/web-ui/sheet";
import { ConfirmDialog } from "@jayantgoyal/web-ui/confirm-dialog";
import { useDraftClose } from "@/components/workspace/use-draft-close";
import { Button } from "@jayantgoyal/web-ui/button";
import { Input } from "@jayantgoyal/web-ui/input";
import { Label } from "@jayantgoyal/web-ui/label";
import { Textarea } from "@jayantgoyal/web-ui/textarea";
import { CardDetails } from "./card-details";
import { CardAttachments } from "./card-attachments";
import { saveBoard } from "@/lib/scratchpad/client";
import type { BoardCard, BoardData } from "@/lib/scratchpad/types";
export function CardDialog({
  data,
  card,
  onClose,
  onSaved,
  initialStatus,
  timeZone,
}: {
  data: BoardData;
  card?: BoardCard;
  onClose: () => void;
  onSaved: () => void;
  initialStatus?: string;
  timeZone?: string;
}) {
  const [section, setSection] = useState<
    "status" | "tags" | "due" | "attachments" | "links" | null
  >(null);
  const [clientId] = useState(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false);
  const [type, setType] = useState(card?.entry_type ?? "text");
  const [uploading, setUploading] = useState(false);
  const [dirty, setDirty] = useState(false);
  const close = useDraftClose(dirty, busy || uploading, onClose);
  const [selected, setSelected] = useState(() =>
    data.attachments
      .filter((a) => a.entry_id === card?.id && a.file)
      .map((a) => a.file_id),
  );
  const files = [
    ...new Map(
      [
        ...data.files,
        ...data.attachments
          .filter((a) => a.entry_id === card?.id && a.file)
          .map((a) => a.file!),
      ].map((f) => [f.id, f]),
    ).values(),
  ];
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || uploading) return;
    const form = new FormData(e.currentTarget);
    setBusy(true);
    try {
      await saveBoard("card.save", {
        id: card?.id,
        client_id: clientId,
        expected: card?.updated_at,
        board_id: data.boardId,
        status_id: form.get("status"),
        tags: form.getAll("tags"),
        due_date: form.get("due_date"),
        due_time: form.get("due_time"),
        due_timezone: form.get("due_timezone"),
        title: form.get("title"),
        content: form.get("content"),
        entry_type: type,
        language: form.get("language"),
        position: card?.position ?? 0,
        links: String(form.get("links") ?? "")
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean),
        files: selected,
      });
      toast.success("Card saved.");
      onSaved();
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Unable to save.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Sheet
        open
        onOpenChange={(open) => {
          if (!open) close.requestClose();
        }}
      >
        <SheetContent
          aria-describedby={undefined}
          className="w-full gap-0 overflow-hidden sm:max-w-2xl"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            document.getElementById("card-title")?.focus();
          }}
        >
          <SheetHeader className="h-[var(--application-header-height)] shrink-0 justify-center border-b px-5 py-0 pr-12">
            <SheetTitle>{card ? "Edit Card" : "New Card"}</SheetTitle>
          </SheetHeader>
          <form
            onSubmit={submit}
            onChangeCapture={(event) => {
              const target = event.target;
              if (
                (target instanceof HTMLInputElement ||
                  target instanceof HTMLTextAreaElement) &&
                ["title", "content", "links", "language"].includes(target.name)
              )
                setDirty(true);
            }}
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
              <fieldset
                disabled={busy || uploading}
                className="min-w-0 space-y-4"
              >
                <div className="space-y-2">
                  <Label htmlFor="card-title">Title</Label>
                  <Input
                    id="card-title"
                    name="title"
                    required
                    maxLength={140}
                    defaultValue={card?.title ?? ""}
                    className="h-11 rounded-lg shadow-none"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="card-content">Content</Label>
                  <Textarea
                    id="card-content"
                    name="content"
                    maxLength={100000}
                    rows={10}
                    defaultValue={card?.content ?? ""}
                    className={`min-h-72 rounded-lg shadow-none ${type === "code" ? "font-mono" : ""}`}
                  />
                </div>
                <div
                  className="flex flex-wrap items-center gap-1"
                  aria-label="Optional card details"
                >
                  {(
                    [
                      { id: "status", label: "Status", icon: Layers },
                      { id: "tags", label: "Tag", icon: Tag },
                      { id: "due", label: "Due date", icon: CalendarDays },
                      { id: "attachments", label: "Attach", icon: Paperclip },
                    ] as const
                  ).map((item) => (
                    <Button
                      key={item.id}
                      type="button"
                      size="sm"
                      variant={section === item.id ? "secondary" : "outline"}
                      className="h-9 min-h-9 gap-1 rounded-lg px-2 text-xs has-[>svg]:px-2"
                      aria-expanded={section === item.id}
                      onClick={() =>
                        setSection(section === item.id ? null : item.id)
                      }
                    >
                      <item.icon aria-hidden="true" className="size-3.5" />
                      {item.label}
                      {item.id === "attachments" && selected.length
                        ? ` (${selected.length})`
                        : ""}
                    </Button>
                  ))}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="size-9 rounded-lg"
                        aria-label="More card options"
                      >
                        <MoreHorizontal aria-hidden="true" className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onSelect={() =>
                          setSection(section === "links" ? null : "links")
                        }
                      >
                        Links
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={() => {
                          setType(type === "code" ? "text" : "code");
                          setDirty(true);
                        }}
                      >
                        {type === "code"
                          ? "Use note format"
                          : "Use code format"}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                {type === "code" && (
                  <div className="space-y-2">
                    <Label htmlFor="card-language">Language (optional)</Label>
                    <Input
                      id="card-language"
                      name="language"
                      maxLength={40}
                      defaultValue={card?.language ?? ""}
                    />
                  </div>
                )}
                <div
                  hidden={section !== "status"}
                  className="space-y-2 rounded-lg border p-4"
                >
                  <Label htmlFor="card-status">Status</Label>
                  <SelectField
                    id="card-status"
                    name="status"
                    defaultValue={
                      card?.status_id ?? initialStatus ?? data.statuses[0]?.id
                    }
                    onValueChange={() => setDirty(true)}
                    required
                  >
                    {data.statuses.map((status) => (
                      <option key={status.id} value={status.id}>
                        {status.name}
                      </option>
                    ))}
                  </SelectField>
                </div>
                <div hidden={section !== "tags" && section !== "due"}>
                  <CardDetails
                    data={data}
                    card={card}
                    timeZone={timeZone}
                    onDraftChange={() => setDirty(true)}
                    visibleSection={section === "due" ? "due" : "tags"}
                  />
                </div>
                <div
                  hidden={section !== "links"}
                  className="space-y-2 rounded-lg border p-4"
                >
                  <Label htmlFor="card-links">One URL per line, up to 20</Label>
                  <Textarea
                    id="card-links"
                    name="links"
                    rows={3}
                    defaultValue={data.links
                      .filter((link) => link.entry_id === card?.id)
                      .map((link) => link.url)
                      .join("\n")}
                    placeholder="https://example.com"
                  />
                </div>
              </fieldset>
              <div
                hidden={section !== "attachments"}
                className="rounded-lg border p-4"
              >
                <CardAttachments
                  files={files}
                  selected={selected}
                  onChange={(ids) => {
                    setSelected(ids);
                    setDirty(true);
                  }}
                  disabled={busy}
                  onUploadingChange={setUploading}
                />
              </div>
            </div>
            <div className="flex shrink-0 items-center justify-between gap-4 border-t bg-background p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <span className="text-xs text-muted-foreground">
                {dirty ? "Unsaved changes" : ""}
              </span>
              <Button className="min-h-11" disabled={busy || uploading}>
                {uploading ? "Uploading…" : busy ? "Saving…" : "Save card"}
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>
      {close.confirming && (
        <ConfirmDialog
          title="Discard Changes?"
          description="Your unsaved card changes will be lost. Uploaded files remain in File Manager."
          actionLabel="Discard changes"
          onConfirm={close.discard}
          onClose={close.cancel}
        />
      )}
    </>
  );
}
