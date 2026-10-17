"use client";

import { useId, useState, type ComponentProps } from "react";
import { CalendarIcon } from "lucide-react";
import { Input } from "./input";
import { Button } from "./button";
import { SelectField } from "./select-field";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

/** Month-only filter: choosing a month never creates a day or a timezone conversion. */
export function MonthField({
  value,
  onValueChange,
  id,
  disabled,
  ...props
}: Omit<ComponentProps<typeof Input>, "value" | "onChange" | "type"> & {
  value: string;
  onValueChange: (value: string) => void;
}) {
  const generated = useId();
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(value.slice(0, 4));
  const baseYear = Number(value.slice(0, 4)) || new Date().getFullYear();
  return (
    <div className="flex min-w-0 items-center gap-2">
      <Input
        {...props}
        id={id ?? generated}
        disabled={disabled}
        type="month"
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        className="min-h-11 w-auto min-w-0 rounded-xl [&::-webkit-calendar-picker-indicator]:hidden"
      />
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (next) setYear(String(baseYear));
        }}
      >
        <PopoverTrigger asChild>
          <Button
            type="button"
            disabled={disabled}
            variant="outline"
            className="size-11 shrink-0 rounded-xl"
            aria-label="Choose month"
          >
            <CalendarIcon aria-hidden="true" className="size-4" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-72 space-y-3">
          <SelectField aria-label="Year" value={year} onValueChange={setYear}>
            {Array.from({ length: 31 }, (_, i) =>
              String(baseYear - 15 + i),
            ).map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </SelectField>
          <div className="grid grid-cols-3 gap-1">
            {Array.from({ length: 12 }, (_, i) => (
              <Button
                key={i}
                type="button"
                variant={
                  value === `${year}-${String(i + 1).padStart(2, "0")}`
                    ? "default"
                    : "ghost"
                }
                className="min-h-11"
                onClick={() => {
                  onValueChange(`${year}-${String(i + 1).padStart(2, "0")}`);
                  setOpen(false);
                }}
              >
                {new Intl.DateTimeFormat("en", { month: "short" }).format(
                  new Date(2000, i, 1),
                )}
              </Button>
            ))}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
