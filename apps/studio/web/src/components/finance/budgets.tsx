"use client";

import { ConfirmDialog } from "@jayantgoyal/web-ui/confirm-dialog";
import { SelectField } from "@jayantgoyal/web-ui/select-field";
import { useState } from "react";
import { Button } from "@jayantgoyal/web-ui/button";
import { Input } from "@jayantgoyal/web-ui/input";
import { Label } from "@jayantgoyal/web-ui/label";
import { saveFinance } from "@/lib/finance/client";
import { amountInput, money, parseMoney } from "@/lib/finance/money";
import { activeCategory, categoryPath } from "@/lib/finance/categories";
import type { FinanceBudget, FinanceData } from "@/lib/finance/types";

export function Budgets({
  data,
  month,
  onSaved,
}: {
  data: FinanceData;
  month: string;
  onSaved: () => void;
}) {
  const [kind, setKind] = useState<"expense" | "income">("expense");
  const [editing, setEditing] = useState<FinanceBudget | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      await saveFinance("budget.save", {
        id: editing?.id,
        kind,
        month: month + "-01",
        category_id: f.get("category"),
        amount_minor: parseMoney(
          String(f.get("amount")),
          data.settings.currency,
        ),
      });
      setEditing(null);
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save.");
    } finally {
      setBusy(false);
    }
  }
  async function remove(id: string) {
    setBusy(true);
    try {
      await saveFinance("budget.delete", { id });
      if (editing?.id === id) setEditing(null);
      onSaved();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to remove.");
      return false;
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="space-y-5 rounded-[1.75rem] border border-border/80 bg-card p-5 sm:p-6">
      <p className="text-sm text-muted-foreground">
        Monthly limits and income targets. Parent totals include their
        subgroups. Overlapping limits are evaluated separately and are never
        added together.
      </p>
      <form
        key={editing?.id ?? kind}
        onSubmit={submit}
        className="grid items-end gap-3 rounded-lg border p-4 sm:grid-cols-3"
      >
        <div className="space-y-2">
          <Label htmlFor="budget-kind">Plan type</Label>
          <SelectField
            id="budget-kind"
            value={kind}
            className="min-h-11 w-full rounded border bg-background p-2"
            onValueChange={(value) => {
              setKind(value as typeof kind);
              setEditing(null);
            }}
          >
            <option value="expense">Spending limit</option>
            <option value="income">Income target</option>
          </SelectField>
          <Label htmlFor="budget-category">Scope</Label>
          <SelectField
            searchable
            id="budget-category"
            name="category"
            className="min-h-11 w-full rounded border bg-background p-2"
            defaultValue={editing?.category_id ?? ""}
          >
            <option value="">Overall {kind}</option>
            {data.categories
              .filter(
                (c) => c.kind === kind && activeCategory(c, data.categories),
              )
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {categoryPath(c.id, data.categories)}
                </option>
              ))}
          </SelectField>
        </div>
        <div className="space-y-2">
          <Label htmlFor="budget-amount">
            Planned ({data.settings.currency})
          </Label>
          <Input
            id="budget-amount"
            name="amount"
            inputMode="decimal"
            required
            defaultValue={
              editing
                ? amountInput(editing.amount_minor, data.settings.currency)
                : ""
            }
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy}>{editing ? "Update" : "Set"} budget</Button>
          {editing && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditing(null)}
            >
              Cancel
            </Button>
          )}
        </div>
      </form>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <ul className="divide-y">
        {data.budgets.map((b) => {
          const actual = BigInt(
            b.category_id
              ? (data.categories.find((c) => c.id === b.category_id)
                  ?.actual_minor ?? "0")
              : b.kind === "expense"
                ? data.expense_minor
                : data.income_minor,
          );
          const remaining = BigInt(b.amount_minor) - actual;
          const percentage = Math.min(
            100,
            Number((actual * 100n) / BigInt(b.amount_minor)),
          );
          return (
            <li key={b.id} className="space-y-2 py-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="font-medium">
                  {b.category_id
                    ? categoryPath(b.category_id, data.categories)
                    : `Overall ${b.kind}`}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setKind(b.kind);
                      setEditing(b);
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={busy}
                    onClick={() => setDeleting(b.id)}
                  >
                    Remove
                  </Button>
                </div>
              </div>
              <p className="text-sm">
                Planned {money(b.amount_minor, data.settings.currency)} ·{" "}
                {b.kind === "expense" ? "Spent" : "Received"}{" "}
                {money(actual.toString(), data.settings.currency)} ·{" "}
                {remaining < 0n
                  ? b.kind === "expense"
                    ? "Exceeded"
                    : "Above target"
                  : "Remaining"}{" "}
                {money(
                  (remaining < 0n ? -remaining : remaining).toString(),
                  data.settings.currency,
                )}
              </p>
              <div
                role="progressbar"
                aria-label={
                  b.category_id
                    ? categoryPath(b.category_id, data.categories)
                    : `Overall ${b.kind}`
                }
                aria-valuenow={percentage}
                aria-valuemin={0}
                aria-valuemax={100}
                className="h-2 overflow-hidden rounded bg-muted"
              >
                <div
                  className={`h-full ${remaining < 0n && b.kind === "expense" ? "bg-destructive" : "bg-emerald-600"}`}
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
      {deleting && (
        <ConfirmDialog
          title="Remove Budget?"
          description="Transactions will remain. This removes the planned limit or target for this month."
          actionLabel="Remove budget"
          onConfirm={() => remove(deleting)}
          onClose={() => setDeleting(null)}
        />
      )}
      {!data.budgets.length && (
        <p className="text-muted-foreground">No budgets set for this month.</p>
      )}
    </section>
  );
}
