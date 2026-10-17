"use client";

import { DateField } from "@jayantgoyal/web-ui/date-field";
import { SelectField } from "@jayantgoyal/web-ui/select-field";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowRightLeft,
  Check,
  Info,
} from "lucide-react";
import { Button } from "@jayantgoyal/web-ui/button";
import { Label } from "@jayantgoyal/web-ui/label";
import { RadioGroup, RadioGroupCard } from "@jayantgoyal/web-ui/radio-group";
import { Textarea } from "@jayantgoyal/web-ui/textarea";
import type {
  FinanceData,
  FinanceKind,
  FinanceRecord,
} from "@/lib/finance/types";
import { amountInput, money } from "@/lib/finance/money";
import { calculateRecordAmount } from "@/lib/finance/amount-expression";
import { saveFinance } from "@/lib/finance/client";
import { activeCategory } from "@/lib/finance/categories";
import { AmountCalculator } from "./amount-calculator";
import { CategoryPicker } from "./category-picker";
const kinds = [
  {
    id: "income",
    label: "Income",
    description: "Money in",
    icon: ArrowDownLeft,
  },
  {
    id: "expense",
    label: "Expense",
    description: "Money out",
    icon: ArrowUpRight,
  },
  {
    id: "transfer",
    label: "Transfer",
    description: "Between accounts",
    icon: ArrowRightLeft,
  },
] as const;
export function RecordForm({
  data,
  record,
  onSaved,
  compact = false,
  onBusyChange,
}: {
  data: FinanceData;
  record?: FinanceRecord;
  onSaved: () => void;
  compact?: boolean;
  onBusyChange?: (busy: boolean) => void;
}) {
  const [kind, setKind] = useState<FinanceKind>(record?.kind ?? "expense"),
    [expression, setExpression] = useState(
      record ? amountInput(record.amount_minor, data.settings.currency) : "",
    ),
    [category, setCategory] = useState(record?.category_id ?? "");
  const accounts = data.accounts.filter((a) => !a.archived);
  const [account, setAccount] = useState(
    record?.account_id ??
      accounts.find((a) => a.id === data.settings.default_account_id)?.id ??
      accounts[0]?.id ??
      "",
  );
  const [destination, setDestination] = useState(
    record?.destination_id ?? accounts.find((a) => a.id !== account)?.id ?? "",
  );
  const [note, setNote] = useState(record?.note ?? ""),
    [date, setDate] = useState(
      record?.occurred_on ??
        new Intl.DateTimeFormat("en-CA", {
          timeZone: "Asia/Kolkata",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        }).format(new Date()),
    );
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [success, setSuccess] = useState(""),
    [clientId, setClientId] = useState(() => crypto.randomUUID());
  const categories = data.categories.filter(
    (c) => c.kind === kind && activeCategory(c, data.categories),
  );
  let calculated: ReturnType<typeof calculateRecordAmount> | undefined;
  try {
    calculated = calculateRecordAmount(expression, data.settings.currency);
  } catch {
    /* The calculator presents validation next to its input. */
  }
  const selectedCategory = categories.find((c) => c.id === category);
  const canSave =
    !!calculated &&
    accounts.some((a) => a.id === account) &&
    (kind === "transfer"
      ? accounts.some((a) => a.id === destination) && account !== destination
      : !!selectedCategory && activeCategory(selectedCategory, categories));
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    onBusyChange?.(true);
    setError("");
    setSuccess("");
    try {
      const amount = calculateRecordAmount(expression, data.settings.currency);
      await saveFinance("record.save", {
        id: record?.id,
        client_id: clientId,
        kind,
        amount_minor: amount.minor,
        account_id: account,
        destination_id: kind === "transfer" ? destination : null,
        category_id: kind !== "transfer" ? category : null,
        occurred_on: date,
        note,
      });
      setSuccess(
        `${kinds.find((k) => k.id === kind)?.label} of ${money(amount.minor, data.settings.currency)} saved.`,
      );
      if (!record) {
        setExpression("");
        setNote("");
        setClientId(crypto.randomUUID());
      }
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save record.");
    } finally {
      setBusy(false);
      onBusyChange?.(false);
    }
  }
  return (
    <form onSubmit={submit} className="space-y-5">
      <fieldset disabled={busy} className="min-w-0 space-y-5">
        <legend className="sr-only">Record type</legend>
        <RadioGroup
          className="grid grid-cols-3 gap-2 sm:gap-3"
          aria-label="Record type"
          value={kind}
          onValueChange={(value) => {
            setKind(value as FinanceKind);
            setCategory("");
            setError("");
            setSuccess("");
          }}
        >
          {kinds.map((type) => (
            <RadioGroupCard
              key={type.id}
              value={type.id}
              className="h-auto min-h-16 flex-col gap-1 rounded-2xl px-2 py-3 shadow-none sm:flex-row sm:gap-3 sm:py-4"
            >
              <type.icon className="size-5 shrink-0" aria-hidden="true" />
              <span>
                <span className="block text-sm font-semibold sm:text-base">
                  {type.label}
                </span>
                <span className="hidden text-xs font-normal opacity-75 sm:block">
                  {type.description}
                </span>
              </span>
            </RadioGroupCard>
          ))}
        </RadioGroup>
        <div
          className={`grid items-start gap-5 ${compact ? "" : "xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,1fr)]"}`}
        >
          <section className="min-w-0 space-y-5 rounded-[1.75rem] border border-border/80 bg-card p-5 sm:p-6">
            {kind !== "transfer" ? (
              <>
                <h2 className="text-lg font-semibold tracking-tight">
                  What is this {kind} for?
                </h2>
                <CategoryPicker
                  categories={categories}
                  value={category}
                  onChange={(id) => {
                    setCategory(id);
                    setSuccess("");
                  }}
                  disabled={busy}
                />
                {!categories.length && (
                  <p className="text-sm text-muted-foreground">
                    Create an {kind} category to get started.{" "}
                    <Link
                      href="/expenses/categories"
                      className="underline underline-offset-4"
                    >
                      Manage categories
                    </Link>
                  </p>
                )}
              </>
            ) : (
              <>
                <h2 className="text-lg font-semibold tracking-tight">
                  Move money between your accounts
                </h2>
                <p className="text-sm leading-6 text-muted-foreground">
                  Transfers don’t need a category and won’t count toward your
                  income, spending or budgets.
                </p>
              </>
            )}
            <div className="space-y-2">
              <Label htmlFor="record-note">Notes (optional)</Label>
              <Textarea
                id="record-note"
                value={note}
                onChange={(e) => {
                  setNote(e.target.value);
                  setSuccess("");
                }}
                maxLength={2000}
                rows={3}
                placeholder="What would you like to remember?"
                className="min-h-24 rounded-xl"
              />
            </div>
            <AmountCalculator
              expression={expression}
              onChange={(value) => {
                setExpression(value);
                setSuccess("");
              }}
              currency={data.settings.currency}
              disabled={busy}
            />
          </section>
          <aside className="min-w-0 space-y-5 rounded-[1.75rem] border border-border/80 bg-card p-5 sm:p-6">
            <h2 className="text-lg font-semibold tracking-tight">
              Record details
            </h2>
            <div className="space-y-2">
              <Label htmlFor="record-account">
                {kind === "transfer" ? "From account" : "Account"}
              </Label>
              <SelectField
                searchable
                id="record-account"
                required
                className="h-12 w-full rounded-xl border border-input bg-background px-3 text-sm"
                value={account}
                onValueChange={(value) => {
                  setAccount(value);
                  if (value === destination) setDestination("");
                }}
              >
                {!accounts.length && (
                  <option value="">No active accounts</option>
                )}
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </SelectField>
            </div>
            {kind === "transfer" && (
              <div className="space-y-2">
                <Label htmlFor="record-destination">To account</Label>
                <SelectField
                  searchable
                  id="record-destination"
                  required
                  className="h-12 w-full rounded-xl border border-input bg-background px-3 text-sm"
                  value={destination}
                  onValueChange={(value) => {
                    setDestination(value);
                    setSuccess("");
                  }}
                >
                  <option value="">Choose destination</option>
                  {accounts
                    .filter((a) => a.id !== account)
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                </SelectField>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="record-date">Date</Label>
              <DateField
                id="record-date"
                type="date"
                required
                value={date}
                onValueChange={(value) => {
                  setDate(value);
                  setSuccess("");
                }}
                className="h-12 rounded-xl"
              />
            </div>
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
              <Info className="mt-1 size-4 shrink-0" aria-hidden="true" />
              <p>
                The amount is always recorded as positive.{" "}
                {kind === "income"
                  ? "Income adds it to your account."
                  : kind === "expense"
                    ? "Expense subtracts it from your account."
                    : "Transfer subtracts it from the source account and adds it to the destination."}
              </p>
            </div>
            {!accounts.length && (
              <p className="text-sm text-muted-foreground">
                <Link
                  href="/expenses/accounts"
                  className="underline underline-offset-4"
                >
                  Create an account
                </Link>{" "}
                before saving your first record.
              </p>
            )}
            {kind === "transfer" && accounts.length < 2 && (
              <p className="text-sm text-muted-foreground">
                A transfer needs two active accounts.
              </p>
            )}
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <Button
              disabled={busy || !canSave}
              className="h-12 w-full rounded-xl"
            >
              <Check className="size-4" aria-hidden="true" />
              {busy ? "Saving…" : record ? "Save changes" : `Save ${kind}`}
            </Button>
          </aside>
        </div>
      </fieldset>
      {success && (
        <p
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-100"
        >
          {success}
        </p>
      )}
    </form>
  );
}
