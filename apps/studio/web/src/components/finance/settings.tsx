"use client";

import { Checkbox } from "@jayantgoyal/web-ui/checkbox";
import { SelectField } from "@jayantgoyal/web-ui/select-field";
import { useState } from "react";
import { Button } from "@jayantgoyal/web-ui/button";
import { Label } from "@jayantgoyal/web-ui/label";
import { CURRENCIES } from "@/lib/finance/money";
import { saveFinance } from "@/lib/finance/client";
import type { FinanceData } from "@/lib/finance/types";
const selectClass =
  "h-12 w-full rounded-xl border border-input bg-background px-3 text-sm";
export function FinanceSettings({
  data,
  onSaved,
}: {
  data: FinanceData;
  onSaved: () => void;
}) {
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [error, setError] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setMessage("");
    setError("");
    try {
      await saveFinance("settings.save", {
        currency: f.get("currency"),
        show_decimals: f.get("decimals") === "on",
        default_account_id: f.get("account"),
        default_view: data.settings.default_view ?? "records",
        date_format: f.get("date_format"),
      });
      onSaved();
      setMessage("Settings saved.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save settings.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      onSubmit={submit}
      className="space-y-6 rounded-[1.75rem] border border-border/80 bg-card p-5 sm:p-6"
    >
      <fieldset disabled={busy} className="grid gap-6 md:grid-cols-2">
        <legend className="sr-only">Finance preferences</legend>
        <div className="space-y-2">
          <Label htmlFor="finance-currency">Currency</Label>
          <SelectField
            id="finance-currency"
            name="currency"
            className={selectClass}
            defaultValue={data.settings.currency}
          >
            {CURRENCIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </SelectField>
          <p className="text-sm leading-6 text-muted-foreground">
            Choose before creating accounts. Currency is fixed once accounts
            exist so balances cannot be silently relabeled.
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="finance-default-account">Default account</Label>
          <SelectField
            id="finance-default-account"
            name="account"
            className={selectClass}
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
          </SelectField>
          <p className="text-sm leading-6 text-muted-foreground">
            Preselect this account when you open New record.
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="finance-date-format">Date format</Label>
          <SelectField
            id="finance-date-format"
            name="date_format"
            className={selectClass}
            defaultValue={data.settings.date_format ?? "dd/mm/yyyy"}
          >
            <option>dd/mm/yyyy</option>
            <option>yyyy-mm-dd</option>
          </SelectField>
        </div>
        <label className="flex min-h-12 items-center gap-3 self-end rounded-xl border p-3 text-sm">
          <Checkbox
            name="decimals"
            defaultChecked={data.settings.show_decimals}
          />
          Show decimal places in dashboard totals
        </label>
      </fieldset>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="text-sm">
          {message}
        </p>
      )}
      <div className="flex flex-wrap gap-3 border-t border-border/70 pt-5">
        <Button disabled={busy} className="h-11 rounded-xl">
          {busy ? "Saving…" : "Save preferences"}
        </Button>
        <Button asChild variant="outline" className="h-11 rounded-xl">
          <a href="/api/finance/export">Download full finance backup</a>
        </Button>
      </div>
    </form>
  );
}
