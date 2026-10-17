"use client";

import { SelectField } from "@jayantgoyal/web-ui/select-field";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@jayantgoyal/web-ui/dialog";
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
  const [clientId] = useState(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [type, setType] = useState(card?.entry_type ?? "text");
  const [uploading, setUploading] = useState(false);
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
    setError("");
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
        links: String(form.get("links"))
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean),
        files: selected,
      });
      onSaved();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy && !uploading) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{card ? "Edit card" : "New card"}</DialogTitle>
          <DialogDescription>
            Keep a note, task, code snippet, links and files together.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-5">
          <fieldset disabled={busy || uploading} className="min-w-0 space-y-4">
            <Label htmlFor="card-title">Title</Label>
            <Input
              id="card-title"
              name="title"
              required
              maxLength={140}
              defaultValue={card?.title ?? ""}
              autoFocus
            />
            <div className="grid gap-4">
              <div className="space-y-2">
                <Label htmlFor="card-status">Status</Label>
                <SelectField
                  id="card-status"
                  name="status"
                  defaultValue={
                    card?.status_id ?? initialStatus ?? data.statuses[0]?.id
                  }
                  className="min-h-11 w-full rounded-xl border bg-background p-3 text-sm"
                  required
                >
                  {data.statuses.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </SelectField>
              </div>
            </div>
            <CardDetails data={data} card={card} timeZone={timeZone} />
            <div className="flex gap-2">
              {(["text", "code"] as const).map((t) => (
                <Button
                  key={t}
                  type="button"
                  aria-pressed={type === t}
                  variant={type === t ? "default" : "outline"}
                  onClick={() => setType(t)}
                >
                  {t === "text" ? "Note" : "Code"}
                </Button>
              ))}
            </div>
            {type === "code" && (
              <>
                <Label htmlFor="card-language">Language (optional)</Label>
                <Input
                  id="card-language"
                  name="language"
                  maxLength={40}
                  defaultValue={card?.language ?? ""}
                />
              </>
            )}
            <Label htmlFor="card-content">Content (optional)</Label>
            <Textarea
              id="card-content"
              name="content"
              maxLength={100000}
              rows={8}
              defaultValue={card?.content ?? ""}
              className={type === "code" ? "font-mono" : ""}
            />
            <Label htmlFor="card-links">Links — one per line, up to 20</Label>
            <Textarea
              id="card-links"
              name="links"
              rows={3}
              defaultValue={data.links
                .filter((l) => l.entry_id === card?.id)
                .map((l) => l.url)
                .join("\n")}
              placeholder="https://example.com"
            />
          </fieldset>
          <CardAttachments
            files={files}
            selected={selected}
            onChange={setSelected}
            disabled={busy}
            onUploadingChange={setUploading}
          />
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button className="min-h-11 w-full" disabled={busy || uploading}>
            {uploading ? "Uploading…" : busy ? "Saving…" : "Save card"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
