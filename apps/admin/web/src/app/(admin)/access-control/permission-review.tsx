"use client";
import { Button } from "@jayantgoyal/web-ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@jayantgoyal/web-ui/dialog";
import type {
  PermissionOverride,
  UserPermissionRow,
} from "@/lib/user-permissions";
const label = (effect: PermissionOverride) =>
  effect === "inherit" ? "Role default" : effect === "allow" ? "Allow" : "Deny";

/** Keep large permission batches reviewable on phones without hiding their exact diff. */
export function PermissionReview({
  open,
  onOpenChange,
  busy,
  email,
  changes,
  rows,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  busy: boolean;
  email: string;
  changes: { key: string; effect: PermissionOverride }[];
  rows: UserPermissionRow[];
  onSave: () => Promise<void>;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!busy) onOpenChange(value);
      }}
    >
      <DialogContent
        className="max-w-xl"
        onEscapeKeyDown={(event) => {
          if (busy) event.preventDefault();
        }}
        onInteractOutside={(event) => {
          if (busy) event.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>Save User Permissions?</DialogTitle>
          <DialogDescription>
            {changes.length} permission changes for {email}. These exceptions
            take precedence over role permissions.
          </DialogDescription>
        </DialogHeader>
        <div className="max-h-[50vh] overflow-auto rounded-md border">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-background">
              <tr>
                <th className="p-3">Permission</th>
                <th className="p-3">Before</th>
                <th className="p-3">After</th>
              </tr>
            </thead>
            <tbody>
              {changes.map((change) => (
                <tr key={change.key} className="border-t">
                  <td className="break-all p-3">{change.key}</td>
                  <td className="p-3">
                    {label(
                      rows.find((row) => row.key === change.key)?.override ??
                        "inherit",
                    )}
                  </td>
                  <td className="p-3 font-medium">{label(change.effect)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            disabled={busy}
            onClick={async () => {
              await onSave();
              onOpenChange(false);
            }}
          >
            {busy ? "Saving…" : "Save permissions"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
