"use client";

import { SelectField } from "@jayantgoyal/web-ui/select-field";
import { ArrowRightLeft, Download } from "lucide-react";
import { Button } from "@jayantgoyal/web-ui/button";
import { SearchField } from "@/components/workspace/search-field";
import { ItemIcon } from "@/components/workspace/appearance-picker";
import { categoryPath } from "@/lib/finance/categories";
import type { FinanceData, FinanceRecord } from "@/lib/finance/types";
export function FinanceRecords({
  data,
  amount,
  query,
  setQuery,
  account,
  setAccount,
  category,
  setCategory,
  page,
  setPage,
  loading,
  exportData,
  onEdit,
  onDelete,
}: {
  data: FinanceData;
  amount: (value: string | number) => string;
  query: string;
  setQuery: (value: string) => void;
  account: string;
  setAccount: (value: string) => void;
  category: string;
  setCategory: (value: string) => void;
  page: number;
  setPage: React.Dispatch<React.SetStateAction<number>>;
  loading: boolean;
  exportData: () => void;
  onEdit: (record: FinanceRecord) => void;
  onDelete: (record: FinanceRecord) => void;
}) {
  return (
    <section className="space-y-4 rounded-[1.75rem] border border-border/80 bg-card p-5 sm:p-6">
      <div className="flex flex-wrap gap-3">
        <SearchField
          aria-label="Search record notes"
          placeholder="Search notes"
          value={query}
          maxLength={120}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
          className="max-w-xs"
        />
        <SelectField
          searchable
          aria-label="Filter account"
          className="min-h-11 rounded border bg-background p-2"
          value={account}
          onValueChange={(value) => {
            setAccount(value);
            setPage(1);
          }}
        >
          <option value="">All accounts</option>
          {data.accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </SelectField>
        <SelectField
          searchable
          aria-label="Filter category"
          className="min-h-11 max-w-full rounded border bg-background p-2"
          value={category}
          onValueChange={(value) => {
            setCategory(value);
            setPage(1);
          }}
        >
          <option value="">All categories</option>
          {data.categories.map((c) => (
            <option key={c.id} value={c.id}>
              {categoryPath(c.id, data.categories)}
            </option>
          ))}
        </SelectField>
        <Button variant="outline" onClick={exportData}>
          <Download aria-hidden="true" />
          Export this page
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Export contains the displayed record page plus your accounts,
        categories, settings and this month’s budgets.
      </p>
      <ul className="divide-y">
        {data.records.map((record) => {
          const cat = data.categories.find((c) => c.id === record.category_id),
            from = data.accounts.find((a) => a.id === record.account_id),
            to = data.accounts.find((a) => a.id === record.destination_id);
          const displayDate =
            data.settings.date_format === "yyyy-mm-dd"
              ? record.occurred_on
              : record.occurred_on.split("-").reverse().join("/");
          return (
            <li
              key={record.id}
              className="flex flex-wrap items-center gap-3 py-3"
            >
              <ItemIcon
                icon={cat?.icon ?? "wallet"}
                color={cat?.color ?? "blue"}
              />
              <div className="min-w-0 flex-1">
                <p className="break-words font-medium">
                  {record.kind === "transfer" ? (
                    <span className="inline-flex items-center gap-1">
                      {from?.name}
                      <ArrowRightLeft aria-hidden="true" className="size-3" />
                      {to?.name}
                    </span>
                  ) : cat ? (
                    categoryPath(cat.id, data.categories)
                  ) : (
                    record.kind
                  )}
                </p>
                <p className="break-words text-sm text-muted-foreground">
                  {displayDate} · {from?.name}
                  {record.note && ` · ${record.note}`}
                </p>
              </div>
              <p
                className={`font-medium tabular-nums ${record.kind === "expense" ? "text-destructive" : ""}`}
              >
                {record.kind === "expense"
                  ? "−"
                  : record.kind === "income"
                    ? "+"
                    : ""}
                {amount(record.amount_minor)}
              </p>
              <Button variant="ghost" size="sm" onClick={() => onEdit(record)}>
                Edit
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onDelete(record)}
              >
                Delete
              </Button>
            </li>
          );
        })}
      </ul>
      {!data.records.length && (
        <p className="py-8 text-muted-foreground">
          No records in this view. Create accounts and categories, then add your
          first record.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="outline"
          disabled={page === 1 || loading}
          onClick={() => setPage((n) => n - 1)}
        >
          Previous
        </Button>
        <span className="text-sm">
          Page {page} · {data.total} records
        </span>
        <Button
          variant="outline"
          disabled={page * 100 >= data.total || loading}
          onClick={() => setPage((n) => n + 1)}
        >
          Next
        </Button>
      </div>
    </section>
  );
}
