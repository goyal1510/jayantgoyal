"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@jayantgoyal/web-ui/button";
import { Input } from "@jayantgoyal/web-ui/input";
import { Label } from "@jayantgoyal/web-ui/label";
import { loadFinance, saveFinance } from "@/lib/finance/client";
import { money } from "@/lib/finance/money";
import type {
  FinanceAccount,
  FinanceCategory,
  FinanceData,
  FinanceRecord,
} from "@/lib/finance/types";
import { ItemIcon } from "@/components/workspace/appearance-picker";
import { FinanceRecords } from "./records";
import { FinanceStructureLists } from "./structure-lists";
import { RecordDialog } from "./record-dialog";
import { StructureDialog } from "./structure-dialog";
import { Budgets } from "./budgets";
import { FinanceSettings } from "./settings";

const views = [
  "records",
  "accounts",
  "categories",
  "budgets",
  "analysis",
  "settings",
] as const;
type View = (typeof views)[number];
export function FinancePage() {
  const [view, setView] = useState<View>("records"),
    [data, setData] = useState<FinanceData | null>(null),
    [error, setError] = useState("");
  const [period, setPeriod] = useState(() =>
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    })
      .format(new Date())
      .slice(0, 7),
  );
  const [account, setAccount] = useState(""),
    [category, setCategory] = useState(""),
    [query, setQuery] = useState(""),
    [page, setPage] = useState(1),
    [loading, setLoading] = useState(true),
    [refresh, setRefresh] = useState(0);
  const [dialog, setDialog] = useState<
    | { type: "record"; item?: FinanceRecord }
    | { type: "account"; item?: FinanceAccount }
    | { type: "category"; item?: FinanceCategory }
    | null
  >(null);
  const appliedPreferences = useRef(false);
  const reload = useCallback(() => setRefresh((n) => n + 1), []);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ month: period, page: String(page) });
    if (account) params.set("account", account);
    if (category) params.set("category", category);
    if (query) params.set("q", query);
    const timer = setTimeout(() => {
      void loadFinance(params, controller.signal)
        .then((next) => {
          if (!controller.signal.aborted) {
            setData(next);
            if (!appliedPreferences.current) {
              appliedPreferences.current = true;
              const saved = next.settings.default_view;
              if (saved && views.includes(saved as View))
                setView(saved as View);
            }
          }
        })
        .catch((e) => {
          if (!controller.signal.aborted)
            setError(e instanceof Error ? e.message : "Unable to load.");
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, 150);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [period, page, account, category, query, refresh]);
  async function archive(
    type: "account" | "category",
    item: FinanceAccount | FinanceCategory,
  ) {
    try {
      await saveFinance(`${type}.archive`, {
        id: item.id,
        archived: !item.archived,
      });
      reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Unable to update.");
    }
  }
  async function removeRecord(record: FinanceRecord) {
    if (
      !confirm(
        "Delete this record? Account balances and budgets will be recalculated.",
      )
    )
      return;
    try {
      await saveFinance("record.delete", { id: record.id });
      reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Unable to delete.");
    }
  }
  function exportData() {
    if (!data) return;
    const blob = new Blob(
      [
        JSON.stringify(
          {
            format: "studio-finance-v1",
            month: period,
            accounts: data.accounts,
            categories: data.categories,
            budgets: data.budgets,
            settings: data.settings,
            records: data.records,
            recordsPage: page,
            totalRecords: data.total,
          },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `finance-${period}-page-${page}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }
  const amount = (value: string | number) =>
    money(
      value,
      data?.settings.currency ?? "INR",
      data?.settings.show_decimals ?? true,
    );
  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">
            Expense Tracker
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Your accounts, daily records, and monthly plans.
          </p>
        </div>
        <Button
          className="min-h-11"
          disabled={!data}
          onClick={() => setDialog({ type: "record" })}
        >
          <Plus aria-hidden="true" />
          Add record
        </Button>
      </header>
      <nav className="flex flex-wrap gap-2" aria-label="Finance views">
        {views.map((v) => (
          <Button
            key={v}
            variant={view === v ? "default" : "ghost"}
            aria-pressed={view === v}
            className="min-h-11 capitalize"
            onClick={() => setView(v)}
          >
            {v}
          </Button>
        ))}
      </nav>
      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-1">
          <Label htmlFor="finance-month">Month</Label>
          <Input
            id="finance-month"
            type="month"
            value={period}
            onChange={(e) => {
              setPeriod(e.target.value);
              setPage(1);
            }}
          />
        </div>
        {data && (
          <div className="flex flex-wrap gap-6 text-sm">
            <p>
              Income{" "}
              <strong className="block text-lg">
                {amount(data.income_minor)}
              </strong>
            </p>
            <p>
              Expenses{" "}
              <strong className="block text-lg">
                {amount(data.expense_minor)}
              </strong>
            </p>
            <p>
              Net movement{" "}
              <strong className="block text-lg">
                {amount(
                  (
                    BigInt(data.income_minor) - BigInt(data.expense_minor)
                  ).toString(),
                )}
              </strong>
            </p>
          </div>
        )}
      </div>
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 rounded border border-destructive/30 p-4"
        >
          <p>{error}</p>
          <Button variant="outline" onClick={reload}>
            Retry
          </Button>
        </div>
      )}
      {loading && (
        <p role="status" className="text-sm text-muted-foreground">
          Loading finance…
        </p>
      )}
      {data && !error && (
        <>
          {view === "records" && (
            <FinanceRecords
              data={data}
              amount={amount}
              query={query}
              setQuery={setQuery}
              account={account}
              setAccount={setAccount}
              category={category}
              setCategory={setCategory}
              page={page}
              setPage={setPage}
              loading={loading}
              exportData={exportData}
              onEdit={(record) => setDialog({ type: "record", item: record })}
              onDelete={(record) => void removeRecord(record)}
            />
          )}
          <FinanceStructureLists
            data={data}
            view={view}
            amount={amount}
            archive={archive}
            onEditAccount={(item) => setDialog({ type: "account", item })}
            onEditCategory={(item) => setDialog({ type: "category", item })}
          />
          {view === "budgets" && (
            <Budgets data={data} month={period} onSaved={reload} />
          )}
          {view === "settings" && (
            <FinanceSettings data={data} onSaved={reload} />
          )}
          {view === "analysis" && (
            <section className="space-y-4">
              <h2 className="text-lg font-medium">
                Spending by top-level group
              </h2>
              <ul className="divide-y">
                {data.categories
                  .filter((c) => c.kind === "expense" && !c.parent_id)
                  .map((c) => (
                    <li key={c.id} className="py-3">
                      <button
                        className="flex min-h-11 w-full items-center justify-between gap-3 text-left"
                        onClick={() => {
                          setCategory(c.id);
                          setPage(1);
                          setView("records");
                        }}
                      >
                        <span className="inline-flex items-center gap-2">
                          <ItemIcon icon={c.icon} color={c.color} />
                          {c.name}
                        </span>
                        <span>{amount(c.actual_minor)}</span>
                      </button>
                      <div className="h-2 rounded bg-muted">
                        <div
                          className="h-full rounded bg-emerald-600"
                          style={{
                            width: `${BigInt(data.expense_minor) > 0n ? Math.min(100, Number((BigInt(c.actual_minor) * 100n) / BigInt(data.expense_minor))) : 0}%`,
                          }}
                        />
                      </div>
                    </li>
                  ))}
              </ul>
              <p className="text-sm text-muted-foreground">
                Select a group to inspect its records. Transfers are excluded
                from spending and income.
              </p>
            </section>
          )}
        </>
      )}
      {dialog &&
        data &&
        (dialog.type === "record" ? (
          <RecordDialog
            data={data}
            record={dialog.item}
            onClose={() => setDialog(null)}
            onSaved={reload}
          />
        ) : (
          <StructureDialog
            data={data}
            type={dialog.type}
            item={dialog.item}
            onClose={() => setDialog(null)}
            onSaved={reload}
          />
        ))}
    </div>
  );
}
