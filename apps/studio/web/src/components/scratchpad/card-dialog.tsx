"use client";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@jayantgoyal/web-ui/dialog";
import { Button } from "@jayantgoyal/web-ui/button";
import { Input } from "@jayantgoyal/web-ui/input";
import { Label } from "@jayantgoyal/web-ui/label";
import { Textarea } from "@jayantgoyal/web-ui/textarea";
import { saveBoard } from "@/lib/scratchpad/client";
import type { BoardCard, BoardData } from "@/lib/scratchpad/types";
export function CardDialog({
  data,
  card,
  onClose,
  onSaved,
}: {
  data: BoardData;
  card?: BoardCard;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [clientId] = useState(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [type, setType] = useState(card?.entry_type ?? "text");
  const [fileSearch, setFileSearch] = useState("");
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
        group_id: form.get("group"),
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
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{card ? "Edit card" : "New card"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <Label htmlFor="card-title">Title</Label>
          <Input
            id="card-title"
            name="title"
            required
            maxLength={140}
            defaultValue={card?.title ?? ""}
            autoFocus
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="card-status">Status</Label>
              <select
                id="card-status"
                name="status"
                defaultValue={card?.status_id ?? data.statuses[0]?.id}
                className="min-h-11 w-full rounded border bg-background p-2"
                required
              >
                {data.statuses.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="card-group">Group</Label>
              <select
                id="card-group"
                name="group"
                defaultValue={card?.group_id ?? ""}
                className="min-h-11 w-full rounded border bg-background p-2"
              >
                <option value="">Ungrouped</option>
                {data.groups.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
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
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">
              Attach File Manager documents (up to 20)
            </legend>
            <Input
              aria-label="Filter available documents"
              value={fileSearch}
              onChange={(e) => setFileSearch(e.target.value)}
              placeholder="Search the latest 200 files"
            />
            <div className="max-h-40 overflow-y-auto rounded border p-2">
              {files
                .filter((f) =>
                  `${f.file_name} ${f.file_path}`
                    .toLowerCase()
                    .includes(fileSearch.toLowerCase()),
                )
                .map((f) => (
                  <label
                    key={f.id}
                    className="flex min-h-11 items-center gap-2 break-all text-sm"
                  >
                    <input
                      type="checkbox"
                      checked={selected.includes(f.id)}
                      disabled={
                        !selected.includes(f.id) && selected.length >= 20
                      }
                      onChange={(e) =>
                        setSelected((ids) =>
                          e.target.checked
                            ? [...ids, f.id]
                            : ids.filter((id) => id !== f.id),
                        )
                      }
                    />
                    {f.file_path}
                  </label>
                ))}
              {!files.length && (
                <p className="text-sm text-muted-foreground">
                  Upload documents in File Manager first.
                </p>
              )}
            </div>
          </fieldset>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button className="min-h-11 w-full" disabled={busy}>
            {busy ? "Saving…" : "Save card"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
