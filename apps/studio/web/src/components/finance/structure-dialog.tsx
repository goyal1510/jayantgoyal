"use client";

import { SelectField } from "@jayantgoyal/web-ui/select-field";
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
import { AppearancePicker } from "@/components/workspace/appearance-picker";
import { saveFinance } from "@/lib/finance/client";
import { amountInput, parseMoney } from "@/lib/finance/money";
import { categoryPath, categorySubtree } from "@/lib/finance/categories";
import type {
  FinanceAccount,
  FinanceCategory,
  FinanceData,
} from "@/lib/finance/types";

export function StructureDialog({
  type,
  item,
  data,
  onClose,
  onSaved,
}: {
  type: "account" | "category";
  item?: FinanceAccount | FinanceCategory;
  data: FinanceData;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [kind, setKind] = useState(
    item?.kind ?? (type === "account" ? "bank" : "expense"),
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const descendants =
    type === "category" && item
      ? categorySubtree(item.id, data.categories)
      : [];
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await saveFinance(`${type}.save`, {
        id: item?.id,
        name: f.get("name"),
        kind,
        icon: f.get("icon"),
        color: f.get("color"),
        parent_id: f.get("parent"),
        opening_minor:
          type === "account"
            ? parseMoney(String(f.get("opening")), data.settings.currency, true)
            : undefined,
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
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {item ? "Edit" : "Create"} {type}
          </DialogTitle>
        </DialogHeader>
        <form className="space-y-3" onSubmit={submit}>
          <Label htmlFor="structure-name">Name</Label>
          <Input
            id="structure-name"
            name="name"
            required
            maxLength={120}
            defaultValue={item?.name}
            autoFocus
          />
          <Label htmlFor="structure-kind">Type</Label>
          <SelectField
            id="structure-kind"
            className="min-h-11 w-full rounded border bg-background p-2"
            value={kind}
            onValueChange={(value) => setKind(value as typeof kind)}
          >
            {(type === "account"
              ? ["bank", "cash", "wallet", "savings", "credit"]
              : ["expense", "income"]
            ).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </SelectField>
          {type === "account" ? (
            <>
              <Label htmlFor="structure-opening">
                Opening balance ({data.settings.currency})
              </Label>
              <Input
                id="structure-opening"
                name="opening"
                inputMode="decimal"
                required
                defaultValue={
                  item && "opening_minor" in item
                    ? amountInput(item.opening_minor, data.settings.currency)
                    : "0"
                }
              />
              <p className="text-sm text-muted-foreground">
                Starting balance, not income. Use a negative balance for
                credit-card debt.
              </p>
            </>
          ) : (
            <>
              <Label htmlFor="structure-parent">Parent group</Label>
              <SelectField
                key={kind}
                id="structure-parent"
                name="parent"
                className="min-h-11 w-full rounded border bg-background p-2"
                defaultValue={
                  item && "parent_id" in item ? (item.parent_id ?? "") : ""
                }
              >
                <option value="">Top level</option>
                {data.categories
                  .filter(
                    (c) =>
                      c.kind === kind &&
                      !c.archived &&
                      !descendants.includes(c.id),
                  )
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {categoryPath(c.id, data.categories)}
                    </option>
                  ))}
              </SelectField>
            </>
          )}
          <AppearancePicker
            initialIcon={item?.icon ?? (type === "account" ? "wallet" : "tag")}
            initialColor={item?.color}
          />
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button disabled={busy} className="min-h-11 w-full">
            {busy ? "Saving…" : "Save"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
