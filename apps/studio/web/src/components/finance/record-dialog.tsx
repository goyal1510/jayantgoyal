"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@jayantgoyal/web-ui/sheet";
import { ConfirmDialog } from "@jayantgoyal/web-ui/confirm-dialog";
import type { FinanceData, FinanceRecord } from "@/lib/finance/types";
import { useDraftClose } from "@/components/workspace/use-draft-close";
import { RecordForm } from "./record-form";

/** The dashboard owns record creation and editing; mobile uses the full viewport. */
export function RecordDialog({
  data,
  record,
  onClose,
  onSaved,
}: {
  data: FinanceData;
  record?: FinanceRecord;
  onClose: () => void;
  onSaved: () => void;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const close = useDraftClose(dirty, busy, onClose);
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
          className="w-full gap-0 overflow-hidden sm:max-w-lg"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            document.getElementById("record-expression")?.focus();
          }}
        >
          <SheetHeader className="h-[var(--application-header-height)] shrink-0 justify-center border-b px-5 py-0 pr-12">
            <SheetTitle>{record ? "Edit Record" : "New Record"}</SheetTitle>
          </SheetHeader>
          <RecordForm
            data={data}
            record={record}
            onBusyChange={setBusy}
            onDirtyChange={setDirty}
            onManage={(path) =>
              close.requestClose(() => {
                onClose();
                router.push(path);
              })
            }
            onSaved={() => {
              onSaved();
              onClose();
            }}
          />
        </SheetContent>
      </Sheet>
      {close.confirming && (
        <ConfirmDialog
          title="Discard Changes?"
          description="Your unsaved record will be lost."
          actionLabel="Discard changes"
          onConfirm={close.discard}
          onClose={close.cancel}
        />
      )}
    </>
  );
}
