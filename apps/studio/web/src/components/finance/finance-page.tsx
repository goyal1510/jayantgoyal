"use client";

import { ConfirmDialog } from "@jayantgoyal/web-ui/confirm-dialog";
import { MonthField } from "@jayantgoyal/web-ui/month-field";
import { PendingIndicator } from "@jayantgoyal/web-ui/pending-indicator";
import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "@jayantgoyal/web-ui/sonner";
import { Button } from "@jayantgoyal/web-ui/button";
import { loadFinance, saveFinance } from "@/lib/finance/client";
import { money } from "@/lib/finance/money";
import type {
  FinanceAccount,
  FinanceCategory,
  FinanceData,
  FinanceRecord,
} from "@/lib/finance/types";
import { CompactPageHeader } from "@jayantgoyal/web-ui/compact-page-header";
import { SpendingSheet } from "./spending-sheet";
import { FinanceRecords } from "./records";
import { FinanceStructureLists } from "./structure-lists";
import { RecordDialog } from "./record-dialog";
import { StructureDialog } from "./structure-dialog";
import { Budgets } from "./budgets";
import { FinanceSettings } from "./settings";

const pageTitles = {
  dashboard: "Expense Tracker",
  accounts: "Accounts",
  categories: "Categories",
  budgets: "Budget Planning",
  settings: "Finance Settings",
};

export function FinancePage({
  view = "dashboard",
}: {
  view: keyof typeof pageTitles;
}) {
  const [data, setData] = useState<FinanceData | null>(null),
    [error, setError] = useState("");
  const showsMonth =
    view === "dashboard" || view === "categories" || view === "budgets";
  const structureType =
    view === "accounts" ? "account" : view === "categories" ? "category" : null;
  const [spendingOpen, setSpendingOpen] = useState(false);
  const [deleting, setDeleting] = useState<FinanceRecord | null>(null);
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
      toast.success(item.archived ? "Restored." : "Archived.");
      reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Unable to update.");
    }
  }
  async function removeRecord(record: FinanceRecord) {
    try {
      await saveFinance("record.delete", { id: record.id });
      toast.success("Record deleted.");
      reload();
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Unable to delete.");
      return false;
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
  const hasHeaderActions = showsMonth || structureType !== null;
  return (
    <div className="w-full min-w-0 space-y-4">
      <CompactPageHeader
        title={pageTitles[view]}
        actions={
          hasHeaderActions && (
            <>
              {showsMonth && (
                <MonthField
                  value={period}
                  className="h-10 rounded-lg shadow-none"
                  onValueChange={(value) => {
                    setPeriod(value);
                    setPage(1);
                  }}
                />
              )}
              {structureType && (
                <Button
                  disabled={!data}
                  onClick={() => setDialog({ type: structureType })}
                >
                  <Plus aria-hidden="true" />
                  Create {structureType}
                </Button>
              )}
              {view === "dashboard" && (
                <Button
                  disabled={!data}
                  className="h-10 rounded-lg"
                  onClick={() => setDialog({ type: "record" })}
                >
                  <Plus aria-hidden="true" />
                  New record
                </Button>
              )}
            </>
          )
        }
      />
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
      {loading && !data && (
        <PendingIndicator
          label="Loading expense tracker"
          className="min-h-32"
        />
      )}
      {data && !error && (
        <>
          {view === "dashboard" && (
            <div className="grid grid-cols-1 divide-y border-y py-2 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              {[
                { label: "Income", value: data.income_minor },
                { label: "Expenses", value: data.expense_minor },
                {
                  label: "Monthly Change",
                  value: (
                    BigInt(data.income_minor) - BigInt(data.expense_minor)
                  ).toString(),
                },
              ].map((item) => (
                <section key={item.label} className="min-w-0 px-3 py-4 sm:px-5">
                  <h2 className="text-sm text-muted-foreground">
                    {item.label}
                  </h2>
                  <p
                    className={`mt-1 break-all text-2xl font-semibold tabular-nums tracking-tight ${item.label === "Monthly Change" ? (BigInt(item.value) >= 0n ? "text-emerald-700 dark:text-emerald-400" : "text-red-600 dark:text-red-400") : ""}`}
                  >
                    {amount(item.value)}
                  </p>
                </section>
              ))}
            </div>
          )}
          {view === "dashboard" && (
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
              onSpending={() => setSpendingOpen(true)}
              onEdit={(record) => setDialog({ type: "record", item: record })}
              onDelete={setDeleting}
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
        </>
      )}
      {spendingOpen && data && (
        <SpendingSheet
          data={data}
          amount={amount}
          onCategory={(id) => {
            setCategory(id);
            setPage(1);
          }}
          onClose={() => setSpendingOpen(false)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Delete Record?"
          description="This cannot be undone. Account balances and budgets will be recalculated."
          onConfirm={() => removeRecord(deleting)}
          onClose={() => setDeleting(null)}
        />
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
