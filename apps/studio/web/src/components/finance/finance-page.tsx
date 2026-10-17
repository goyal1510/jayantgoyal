"use client";

import { ConfirmDialog } from "@jayantgoyal/web-ui/confirm-dialog";
import { MonthField } from "@jayantgoyal/web-ui/month-field";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Wallet,
  LayoutDashboard,
  Tags,
  Target,
  Settings2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@jayantgoyal/web-ui/button";
import { Label } from "@jayantgoyal/web-ui/label";
import { loadFinance, saveFinance } from "@/lib/finance/client";
import { money } from "@/lib/finance/money";
import type {
  FinanceAccount,
  FinanceCategory,
  FinanceData,
  FinanceRecord,
} from "@/lib/finance/types";
import { WorkspaceHeader } from "@jayantgoyal/web-ui/workspace-header";
import { RecordForm } from "./record-form";
import { ItemIcon } from "@/components/workspace/appearance-picker";
import { FinanceRecords } from "./records";
import { FinanceStructureLists } from "./structure-lists";
import { RecordDialog } from "./record-dialog";
import { StructureDialog } from "./structure-dialog";
import { Budgets } from "./budgets";
import { FinanceSettings } from "./settings";

const pageDetails = {
  entry: {
    title: "New record",
    description:
      "Capture income, expenses and transfers. Calculate the amount as you go.",
    icon: Wallet,
  },
  dashboard: {
    title: "Dashboard",
    description: "Your monthly income, spending and records in one place.",
    icon: LayoutDashboard,
  },
  accounts: {
    title: "Accounts",
    description:
      "Manage where your money sits, opening balances and account details.",
    icon: Wallet,
  },
  categories: {
    title: "Categories",
    description:
      "Organize income and spending into groups and as many subcategories as you need.",
    icon: Tags,
  },
  budgets: {
    title: "Budget planning",
    description:
      "Plan monthly spending limits and income targets for any group or subgroup.",
    icon: Target,
  },
  settings: {
    title: "Finance settings",
    description: "Set your currency, preferred account and display options.",
    icon: Settings2,
  },
};
export function FinancePage({
  view = "entry",
}: {
  view: keyof typeof pageDetails;
}) {
  const [data, setData] = useState<FinanceData | null>(null),
    [error, setError] = useState("");
  const detail = pageDetails[view];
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
    | { type: "record"; item: FinanceRecord }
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
      reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Unable to update.");
    }
  }
  async function removeRecord(record: FinanceRecord) {
    try {
      await saveFinance("record.delete", { id: record.id });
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
  return (
    <div className="min-w-0 w-full space-y-6">
      <WorkspaceHeader
        icon={detail.icon}
        title={detail.title}
        description={detail.description}
        tone="sage"
        actions={
          view === "entry" ? undefined : view === "accounts" ||
            view === "categories" ? (
            <Button
              className="h-11 rounded-xl"
              disabled={!data}
              onClick={() =>
                setDialog({
                  type: view === "accounts" ? "account" : "category",
                })
              }
            >
              <Plus aria-hidden="true" />
              Create {view === "accounts" ? "account" : "category"}
            </Button>
          ) : (
            <Button asChild className="h-11 rounded-xl">
              <Link href="/expenses">
                <Plus aria-hidden="true" />
                New record
              </Link>
            </Button>
          )
        }
      />
      {["dashboard", "categories", "budgets"].includes(view) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/80 bg-card p-4 sm:p-5">
          <Label htmlFor="finance-month">
            {view === "budgets" ? "Plan for" : "Viewing month"}
          </Label>
          <MonthField
            id="finance-month"
            className="h-11 w-auto rounded-xl"
            value={period}
            onValueChange={(value) => {
              setPeriod(value);
              setPage(1);
            }}
          />
        </div>
      )}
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
          {view === "entry" && <RecordForm data={data} onSaved={reload} />}
          {view === "dashboard" && (
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                { label: "Income", value: data.income_minor },
                { label: "Expenses", value: data.expense_minor },
                {
                  label: "Net movement",
                  value: (
                    BigInt(data.income_minor) - BigInt(data.expense_minor)
                  ).toString(),
                },
              ].map((item) => (
                <section
                  key={item.label}
                  className="min-w-0 rounded-[1.75rem] border border-border/80 bg-card p-5 sm:p-6"
                >
                  <h2 className="text-sm text-muted-foreground">
                    {item.label}
                  </h2>
                  <p className="mt-3 break-all text-3xl font-semibold tabular-nums tracking-tight">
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
          {view === "dashboard" && (
            <section className="space-y-4 rounded-[1.75rem] border border-border/80 bg-card p-5 sm:p-6">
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
      {deleting && (
        <ConfirmDialog
          title="Delete record?"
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
