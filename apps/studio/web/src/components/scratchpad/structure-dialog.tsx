"use client";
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
import { AppearancePicker } from "@/components/workspace/appearance-picker";
import { saveBoard } from "@/lib/scratchpad/client";
import type { Board, BoardColumn } from "@/lib/scratchpad/types";
export interface StructureSelection {
  type: "board" | "status" | "tag";
  item?: Board | BoardColumn;
}
export function BoardStructureDialog({
  selection,
  boardId,
  onClose,
  onSaved,
}: {
  selection: StructureSelection;
  boardId: string | null;
  onClose: () => void;
  onSaved: (id?: string) => void;
}) {
  const { type, item } = selection;
  const column = item as BoardColumn | undefined;
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      const result = await saveBoard(
        type === "board" && !item ? "board.create" : `${type}.save`,
        {
          id: item?.id,
          board_id: boardId,
          name: form.get("name"),
          position: Number(form.get("position") ?? 0),
          icon: form.get("icon"),
          color: form.get("color"),
        },
      );
      onSaved(type === "board" ? result.id : undefined);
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
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {item ? "Edit" : "Create"} {type}
          </DialogTitle>
          <DialogDescription>
            Customize your workspace. Changes sync to your account.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <fieldset disabled={busy} className="space-y-4">
            <Label htmlFor="structure-name">Name</Label>
            <Input
              id="structure-name"
              name="name"
              required
              maxLength={120}
              defaultValue={item?.name ?? ""}
              autoFocus
            />
            {type !== "board" && (
              <>
                <Label htmlFor="structure-order">Display order</Label>
                <Input
                  id="structure-order"
                  name="position"
                  type="number"
                  min={0}
                  max={2147483647}
                  step={1}
                  required
                  defaultValue={column?.position ?? 0}
                />
                <AppearancePicker
                  showIcons={type === "tag"}
                  initialIcon={column?.icon ?? "folder"}
                  initialColor={column?.color ?? "sage"}
                />
              </>
            )}
          </fieldset>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button className="min-h-11 w-full" disabled={busy}>
            {busy ? "Saving…" : "Save"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
