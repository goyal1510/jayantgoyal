"use client";

import { useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Button } from "./button";
import { SelectField } from "./select-field";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

const longMonth = new Intl.DateTimeFormat("en", {
  month: "long",
  timeZone: "UTC",
});
const shortMonth = new Intl.DateTimeFormat("en", {
  month: "short",
  timeZone: "UTC",
});
const months = Array.from({ length: 12 }, (_, index) => {
  const date = new Date(Date.UTC(2000, index, 1));
  return {
    number: String(index + 1).padStart(2, "0"),
    label: longMonth.format(date),
    shortLabel: shortMonth.format(date),
  };
});

/** Selects a calendar month as YYYY-MM without introducing a date or time zone. */
export function MonthField({
  value,
  onValueChange,
  disabled,
  className,
}: {
  value: string;
  onValueChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [selectedYear, selectedMonth] = value.split("-");
  const baseYear = Number(selectedYear) || new Date().getFullYear();
  const [year, setYear] = useState(baseYear);
  const month = months.find(({ number }) => number === selectedMonth);
  const label = month ? `${month.label} ${selectedYear}` : "Choose month";
  const firstYear = Math.max(1, baseYear - 15);
  const lastYear = Math.min(9999, baseYear + 15);

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setYear(baseYear);
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          className={className}
          aria-label={month ? `Choose month, ${label}` : label}
        >
          <CalendarDays aria-hidden="true" />
          {label}
          <ChevronDown
            aria-hidden="true"
            className="size-3.5 text-muted-foreground"
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label="Choose month"
        className="w-64 space-y-2"
      >
        <div className="flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Previous year"
            disabled={year <= firstYear}
            onClick={() => setYear(year - 1)}
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
          <SelectField
            aria-label="Year"
            value={year}
            onValueChange={(next) => setYear(Number(next))}
            className="h-8 min-w-0 w-auto border-transparent bg-transparent font-medium shadow-none"
          >
            {Array.from({ length: lastYear - firstYear + 1 }, (_, index) => {
              const option = firstYear + index;
              return (
                <option key={option} value={option}>
                  {option}
                </option>
              );
            })}
          </SelectField>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Next year"
            disabled={year >= lastYear}
            onClick={() => setYear(year + 1)}
          >
            <ChevronRight aria-hidden="true" />
          </Button>
        </div>
        <div className="grid grid-cols-4 gap-1 border-t pt-2">
          {months.map(({ number, label: monthLabel, shortLabel }) => {
            const nextValue = `${String(year).padStart(4, "0")}-${number}`;
            const isSelected = value === nextValue;
            return (
              <Button
                key={number}
                type="button"
                size="sm"
                variant={isSelected ? "default" : "ghost"}
                aria-label={`${monthLabel} ${year}`}
                aria-pressed={isSelected}
                onClick={() => {
                  onValueChange(nextValue);
                  setOpen(false);
                }}
              >
                {shortLabel}
              </Button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
