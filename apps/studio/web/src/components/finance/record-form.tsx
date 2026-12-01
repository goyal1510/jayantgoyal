"use client";

import { toast } from "@jayantgoyal/web-ui/sonner";

import { DateField } from "@jayantgoyal/web-ui/date-field";
import { SelectField } from "@jayantgoyal/web-ui/select-field";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowRightLeft,
  Check,
  Plus,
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
  onDirtyChange,
  onManage,
  onBusyChange,
}: {
  data: FinanceData;
  record?: FinanceRecord;
  onSaved: () => void;
  onDirtyChange?: (dirty: boolean) => void;
  onManage: (path: string) => void;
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
  const draft = JSON.stringify([
    kind,
    expression,
    category,
    account,
    destination,
    note,
    date,
  ]);
  const initialDraft = useRef(draft);
  const inFlight = useRef(false);
  const [showNote, setShowNote] = useState(!!record?.note);
  useEffect(() => {
    onDirtyChange?.(draft !== initialDraft.current);
  }, [draft, onDirtyChange]);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (inFlight.current || !canSave) return;
    inFlight.current = true;
    setBusy(true);
    onBusyChange?.(true);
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
      toast.success(
        `${kinds.find((k) => k.id === kind)?.label} of ${money(amount.minor, data.settings.currency)} saved.`,
      );
      if (!record) {
        setExpression("");
        setNote("");
        setClientId(crypto.randomUUID());
      }
      onSaved();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Unable to save record.");
    } finally {
      inFlight.current = false;
      setBusy(false);
      onBusyChange?.(false);
    }
  }
  return (
    <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
      <fieldset
        disabled={busy}
        className="min-h-0 min-w-0 flex-1 space-y-5 overflow-y-auto p-3 sm:p-5"
      >
        <legend className="sr-only">Record details</legend>
        <RadioGroup
          className="grid grid-cols-3 gap-1 rounded-lg border p-1"
          aria-label="Record type"
          value={kind}
          onValueChange={(value) => {
            setKind(value as FinanceKind);
            setCategory("");
          }}
        >
          {kinds.map((type) => (
            <RadioGroupCard
              key={type.id}
              value={type.id}
              className="min-h-10 justify-center rounded-md border-0 bg-transparent px-2 py-2 text-sm shadow-none data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
            >
              {type.label}
            </RadioGroupCard>
          ))}
        </RadioGroup>
        <AmountCalculator
          expression={expression}
          onChange={setExpression}
          currency={data.settings.currency}
          disabled={busy}
        />
        {kind !== "transfer" ? (
          <>
            <CategoryPicker
              categories={categories}
              value={category}
              onChange={setCategory}
              disabled={busy}
            />
            {!categories.length && (
              <p className="text-sm text-muted-foreground">
                Create an {kind} category to get started.{" "}
                <button
                  type="button"
                  onClick={() => onManage("/expenses/categories")}
                  className="underline underline-offset-4"
                >
                  Manage categories
                </button>
              </p>
            )}
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Transfers move money between accounts and are excluded from income,
            spending and budgets.
          </p>
        )}
        <div className="space-y-2">
          <Label htmlFor="record-account">
            {kind === "transfer" ? "From account" : "Account"}
          </Label>
          <SelectField
            searchable
            id="record-account"
            required
            value={account}
            onValueChange={(value) => {
              setAccount(value);
              if (value === destination) setDestination("");
            }}
          >
            {!accounts.length && <option value="">No active accounts</option>}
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
              value={destination}
              onValueChange={setDestination}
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
            onValueChange={setDate}
          />
        </div>
        {showNote ? (
          <div className="space-y-2">
            <Label htmlFor="record-note">Note (optional)</Label>
            <Textarea
              id="record-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={2000}
              rows={3}
            />
          </div>
        ) : (
          <Button
            type="button"
            variant="ghost"
            onClick={() => setShowNote(true)}
          >
            <Plus aria-hidden="true" className="size-4" />
            Add note
          </Button>
        )}
        {!accounts.length && (
          <p className="text-sm text-muted-foreground">
            <button
              type="button"
              onClick={() => onManage("/expenses/accounts")}
              className="underline"
            >
              Create an account
            </button>{" "}
            before saving your first record.
          </p>
        )}
        {kind === "transfer" && accounts.length < 2 && (
          <p className="text-sm text-muted-foreground">
            A transfer needs two active accounts.
          </p>
        )}
      </fieldset>
      <div className="shrink-0 border-t bg-background p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <Button disabled={busy || !canSave} className="min-h-11 w-full">
          <Check className="size-4" aria-hidden="true" />
          {busy ? "Saving…" : record ? "Save changes" : `Save ${kind}`}
        </Button>
      </div>
    </form>
  );
}
