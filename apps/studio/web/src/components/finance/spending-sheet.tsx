"use client";

import { useRef } from "react";

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@jayantgoyal/web-ui/sheet";
import { ItemIcon } from "@/components/workspace/appearance-picker";
import type { FinanceData } from "@/lib/finance/types";

/** Keeps the existing spending drill-down available without crowding the record register. */
export function SpendingSheet({
  data,
  amount,
  onCategory,
  onClose,
}: {
  data: FinanceData;
  amount: (value: string | number) => string;
  onCategory: (id: string) => void;
  onClose: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const categories = data.categories.filter(
    (category) => category.kind === "expense" && !category.parent_id,
  );
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent
        aria-describedby={undefined}
        className="w-full gap-0 sm:max-w-lg"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          heading.current?.focus();
        }}
      >
        <SheetHeader className="h-[var(--application-header-height)] shrink-0 justify-center border-b px-5 py-0 pr-12">
          <SheetTitle ref={heading} tabIndex={-1} className="outline-none">
            Spending Breakdown
          </SheetTitle>
        </SheetHeader>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3 sm:p-5">
          <p className="text-sm text-muted-foreground">
            Select a group to filter its records. Transfers are excluded.
          </p>
          <ul className="divide-y">
            {categories.map((category) => (
              <li key={category.id} className="space-y-2 py-3">
                <button
                  className="flex min-h-11 w-full items-center justify-between gap-3 text-left"
                  onClick={() => {
                    onCategory(category.id);
                    onClose();
                  }}
                >
                  <span className="inline-flex min-w-0 items-center gap-2 break-words">
                    <ItemIcon icon={category.icon} color={category.color} />
                    {category.name}
                  </span>
                  <span className="shrink-0 tabular-nums">
                    {amount(category.actual_minor)}
                  </span>
                </button>
                <div className="h-1.5 rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-emerald-600"
                    style={{
                      width: `${BigInt(data.expense_minor) > 0n ? Math.min(100, Number((BigInt(category.actual_minor) * 100n) / BigInt(data.expense_minor))) : 0}%`,
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
          {!categories.length && (
            <p className="text-sm text-muted-foreground">
              No spending groups yet.
            </p>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
