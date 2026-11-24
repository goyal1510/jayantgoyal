"use client";

import { SelectField } from "@jayantgoyal/web-ui/select-field";
import { ArrowRightLeft, Download, MoreHorizontal } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@jayantgoyal/web-ui/dropdown-menu";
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
  onSpending,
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
  onSpending: () => void;
  onEdit: (record: FinanceRecord) => void;
  onDelete: (record: FinanceRecord) => void;
}) {
  return (
    <section className="space-y-6">
      <div className="grid grid-cols-[minmax(0,1fr)_2.5rem] items-center gap-3 sm:grid-cols-[minmax(12rem,1fr)_11rem_11rem_2.5rem]">
        <SearchField
          aria-label="Search record notes"
          placeholder="Search transactions"
          value={query}
          maxLength={120}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
          className="col-start-1 h-10 rounded-lg sm:col-auto"
        />
        <div className="col-span-2 grid grid-cols-2 gap-3 sm:contents">
          <SelectField
            searchable
            aria-label="Filter account"
            className="h-10 min-h-10 rounded-lg border bg-background px-3 shadow-none dark:bg-background"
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
            className="h-10 min-h-10 max-w-full rounded-lg border bg-background px-3 shadow-none dark:bg-background"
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
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              className="col-start-2 row-start-1 size-10 rounded-lg shadow-none dark:bg-background sm:col-auto sm:row-auto"
              aria-label="Record options"
            >
              <MoreHorizontal aria-hidden="true" className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={exportData}>
              <Download aria-hidden="true" className="size-4" />
              Export this page
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onSpending}>
              Spending breakdown
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div
        aria-hidden="true"
        className="hidden grid-cols-[7rem_minmax(0,1fr)_9rem_9rem_2.75rem] gap-3 border-b pb-2 text-sm text-muted-foreground lg:grid"
      >
        <span>Date</span>
        <span>Category / Note</span>
        <span>Account</span>
        <span className="text-right">Amount</span>
        <span />
      </div>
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
              className="grid grid-cols-[minmax(0,1fr)_auto_2.75rem] items-center gap-2 py-3 lg:grid-cols-[7rem_minmax(0,1fr)_9rem_9rem_2.75rem] lg:gap-3"
            >
              <span className="hidden text-sm text-muted-foreground lg:block">
                {displayDate}
              </span>
              <div className="flex min-w-0 items-start gap-3">
                <ItemIcon
                  icon={cat?.icon ?? "wallet"}
                  color={cat?.color ?? "blue"}
                />
                <div className="min-w-0">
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
                  <p className="line-clamp-2 break-words text-sm text-muted-foreground">
                    <span className="lg:hidden">
                      {displayDate} · {from?.name}
                      {record.note && " · "}
                    </span>
                    {record.note}
                  </p>
                </div>
              </div>
              <span className="hidden truncate text-sm lg:block">
                {from?.name}
              </span>
              <p
                className={`text-right text-sm font-medium tabular-nums ${record.kind === "expense" ? "text-red-600 dark:text-red-400" : record.kind === "income" ? "text-emerald-700 dark:text-emerald-400" : ""}`}
              >
                {record.kind === "expense"
                  ? "−"
                  : record.kind === "income"
                    ? "+"
                    : ""}
                {amount(record.amount_minor)}
              </p>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-11"
                    aria-label={`Actions for ${displayDate} ${record.kind}`}
                  >
                    <MoreHorizontal aria-hidden="true" className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => onEdit(record)}>
                    Edit record
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="text-destructive"
                    onSelect={() => onDelete(record)}
                  >
                    Delete record
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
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
      {(data.total > 100 || page > 1) && (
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
      )}
    </section>
  );
}
