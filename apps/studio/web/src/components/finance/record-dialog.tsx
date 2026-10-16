"use client";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Edit record</DialogTitle>
          <DialogDescription>
            Update the category, notes, calculation and account details.
          </DialogDescription>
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
