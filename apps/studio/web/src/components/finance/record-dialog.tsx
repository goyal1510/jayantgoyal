"use client";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@jayantgoyal/web-ui/dialog";
import type { FinanceData, FinanceRecord } from "@/lib/finance/types";
import { RecordForm } from "./record-form";
export function RecordDialog({
  data,
  record,
  onClose,
  onSaved,
}: {
  data: FinanceData;
  record: FinanceRecord;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        className="max-h-[90vh] overflow-y-auto sm:max-w-3xl"
      >
        <DialogHeader>
          <DialogTitle>Edit Record</DialogTitle>
        </DialogHeader>
        <RecordForm
          onBusyChange={setBusy}
          compact
          data={data}
          record={record}
          onSaved={() => {
            onSaved();
            onClose();
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
