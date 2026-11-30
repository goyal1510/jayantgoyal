"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { ArrowLeft } from "lucide-react";
import { QuickToolHeaderActions } from "@jayantgoyal/web-ui/application-quick-tools";
import { Button } from "@jayantgoyal/web-ui/button";
import { Input } from "@jayantgoyal/web-ui/input";
import { Label } from "@jayantgoyal/web-ui/label";
import { toast } from "@jayantgoyal/web-ui/sonner";
import { saveBoard } from "@/lib/scratchpad/client";

/** Creates a board without discarding the quick capture's pending card or attachment. */
export function QuickCreateBoard({
  onCreated,
  onCancel,
}: {
  onCreated: (id: string) => void;
  onCancel: () => void;
}) {
  const formId = useId();
  const nameId = useId();
  const pending = useRef(false);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || !name.trim()) return;
    pending.current = true;
    setSaving(true);
    try {
      const result = await saveBoard("board.create", { name: name.trim() });
      if (!result.id)
        throw new Error(
          "Could not confirm the new board. Reload your boards before trying again.",
        );
      toast.success("Board created.");
      onCreated(result.id);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not create the board.",
      );
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  return (
    <>
      <QuickToolHeaderActions>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Cancel board creation"
          disabled={saving}
          onClick={onCancel}
        >
          <ArrowLeft aria-hidden="true" />
        </Button>
        <Button
          type="submit"
          form={formId}
          size="sm"
          disabled={saving || !name.trim()}
        >
          {saving ? "Creating…" : "Create"}
        </Button>
      </QuickToolHeaderActions>
      <form id={formId} onSubmit={create} className="space-y-3">
        <h3 className="text-sm font-semibold">New Board</h3>
        <div className="space-y-2">
          <Label htmlFor={nameId}>Board name</Label>
          <Input
            id={nameId}
            autoFocus
            required
            maxLength={120}
            value={name}
            disabled={saving}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
      </form>
    </>
  );
}
