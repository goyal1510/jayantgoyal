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
import type {
  FinanceData,
  FinanceKind,
  FinanceRecord,
} from "@/lib/finance/types";
import { amountInput, parseMoney } from "@/lib/finance/money";
import { activeCategory, categoryPath } from "@/lib/finance/categories";
import { saveFinance } from "@/lib/finance/client";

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
  const [kind, setKind] = useState<FinanceKind>(record?.kind ?? "expense");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [clientId] = useState(() => crypto.randomUUID());
  const accounts = data.accounts.filter((a) => !a.archived);
  const categories = data.categories.filter(
    (c) => c.kind === kind && activeCategory(c, data.categories),
  );
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await saveFinance("record.save", {
        id: record?.id,
        client_id: clientId,
        kind,
        amount_minor: parseMoney(
          String(form.get("amount")),
          data.settings.currency,
        ),
        account_id: form.get("account"),
        destination_id: form.get("destination"),
        category_id: form.get("category"),
        occurred_on: form.get("date"),
        note: form.get("note"),
      });
      onSaved();
      onClose();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to save.");
    } finally {
      setBusy(false);
    }
  }
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{record ? "Edit record" : "Add record"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(["expense", "income", "transfer"] as const).map((type) => (
              <Button
                key={type}
                type="button"
                aria-pressed={kind === type}
                variant={kind === type ? "default" : "outline"}
                disabled={busy}
                onClick={() => setKind(type)}
              >
                {type}
              </Button>
            ))}
          </div>
          <Label htmlFor="record-amount">
            Amount ({data.settings.currency})
          </Label>
          <Input
            id="record-amount"
            name="amount"
            inputMode="decimal"
            required
            autoFocus
            defaultValue={
              record
                ? amountInput(record.amount_minor, data.settings.currency)
                : ""
            }
            className="h-14 text-2xl"
          />
          <Label htmlFor="record-account">
            {kind === "transfer" ? "From account" : "Account"}
          </Label>
          <select
            id="record-account"
            name="account"
            className="min-h-11 w-full rounded border bg-background p-2"
            required
            defaultValue={
              record?.account_id ??
              data.settings.default_account_id ??
              accounts[0]?.id
            }
          >
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          {kind === "transfer" ? (
            <>
              <Label htmlFor="record-destination">To account</Label>
              <select
                id="record-destination"
                name="destination"
                className="min-h-11 w-full rounded border bg-background p-2"
                required
                defaultValue={record?.destination_id ?? accounts[1]?.id}
              >
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
              <p className="text-sm text-muted-foreground">
                Moves money between accounts. Does not count as income or
                spending.
              </p>
            </>
          ) : (
            <>
              <Label htmlFor="record-category">Category</Label>
              <select
                key={kind}
                id="record-category"
                name="category"
                className="min-h-11 w-full rounded border bg-background p-2"
                required
                defaultValue={record?.category_id ?? categories[0]?.id}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {categoryPath(c.id, data.categories)}
                  </option>
                ))}
              </select>
            </>
          )}
          <Label htmlFor="record-date">Date</Label>
          <Input
            id="record-date"
            name="date"
            type="date"
            required
            defaultValue={record?.occurred_on ?? date}
          />
          <Label htmlFor="record-note">Note (optional)</Label>
          <Textarea
            id="record-note"
            name="note"
            maxLength={2000}
            defaultValue={record?.note ?? ""}
          />
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button
            className="min-h-11 w-full"
            disabled={
              busy ||
              !accounts.length ||
              (kind !== "transfer" && !categories.length) ||
              (kind === "transfer" && accounts.length < 2)
            }
          >
            {busy ? "Saving…" : "Save record"}
          </Button>
          {!accounts.length && (
            <p className="text-sm">Create an account first.</p>
          )}
          {kind !== "transfer" && !categories.length && (
            <p className="text-sm">Create an {kind} category first.</p>
          )}
        </form>
      </DialogContent>
    </Dialog>
  );
}
