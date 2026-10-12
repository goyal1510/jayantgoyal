"use client";
import { useState } from "react";
import { Button } from "@jayantgoyal/web-ui/button";
import { Label } from "@jayantgoyal/web-ui/label";
import { CURRENCIES } from "@/lib/finance/money";
import { saveFinance } from "@/lib/finance/client";
import type { FinanceData } from "@/lib/finance/types";

export function FinanceSettings({
  data,
  onSaved,
}: {
  data: FinanceData;
  onSaved: () => void;
}) {
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setMessage("");
    try {
      await saveFinance("settings.save", {
        currency: f.get("currency"),
        show_decimals: f.get("decimals") === "on",
        default_account_id: f.get("account"),
        default_view: f.get("view"),
        date_format: f.get("date_format"),
      });
      onSaved();
      setMessage("Settings saved.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Unable to save settings.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="max-w-lg space-y-4">
      <div className="space-y-2">
        <Label htmlFor="finance-currency">Currency</Label>
        <select
          id="finance-currency"
          name="currency"
          className="min-h-11 w-full rounded border bg-background p-2"
          defaultValue={data.settings.currency}
        >
          {CURRENCIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <p className="text-sm text-muted-foreground">
          Choose before creating accounts. Currency is fixed once accounts exist
          so balances cannot be silently relabeled.
        </p>
      </div>
      <label className="flex min-h-11 items-center gap-2">
        <input
          type="checkbox"
          name="decimals"
          defaultChecked={data.settings.show_decimals}
        />
        Show decimal places
      </label>
      <Label htmlFor="finance-default-account">Default account</Label>
      <select
        id="finance-default-account"
        name="account"
        className="min-h-11 w-full rounded border bg-background p-2"
        defaultValue={data.settings.default_account_id ?? ""}
      >
        <option value="">Choose each time</option>
        {data.accounts
          .filter((a) => !a.archived)
          .map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
      </select>
      <Label htmlFor="finance-default-view">Default view</Label>
      <select
        id="finance-default-view"
        name="view"
        className="min-h-11 w-full rounded border bg-background p-2"
        defaultValue={data.settings.default_view ?? "records"}
      >
        {["records", "accounts", "categories", "budgets", "analysis"].map(
          (v) => (
            <option key={v}>{v}</option>
          ),
        )}
      </select>
      <Label htmlFor="finance-date-format">Date format</Label>
      <select
        id="finance-date-format"
        name="date_format"
        className="min-h-11 w-full rounded border bg-background p-2"
        defaultValue={data.settings.date_format ?? "dd/mm/yyyy"}
      >
        <option>dd/mm/yyyy</option>
        <option>yyyy-mm-dd</option>
      </select>
      <p role="status" className="text-sm">
        {message}
      </p>
      <Button asChild variant="outline">
        <a href="/api/finance/export">Download full finance backup</a>
      </Button>
      <Button disabled={busy}>{busy ? "Saving…" : "Save preferences"}</Button>
    </form>
  );
}
