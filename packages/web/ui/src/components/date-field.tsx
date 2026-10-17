"use client";

import { useEffect, useId, useRef, useState, type ComponentProps } from "react";
import { CalendarIcon } from "lucide-react";
import { Input } from "./input";
import { Button } from "./button";
import { Calendar } from "./calendar";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { calendarDateValue, parseCalendarDate } from "../lib/calendar-value";
import { cn } from "../lib/utils";

type DateFieldProps = Omit<
  ComponentProps<typeof Input>,
  "value" | "defaultValue" | "onChange" | "type"
> & {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  type?: "date" | "datetime-local";
};

/** A shadcn calendar alongside an editable, validated date input; values remain ISO date/local-datetime strings. */
export function DateField({
  value,
  defaultValue = "",
  onValueChange,
  type = "date",
  className,
  disabled,
  id,
  min,
  max,
  ...props
}: DateFieldProps) {
  const [internal, setInternal] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const generated = useId();
  const current = value ?? internal;
  const selected = parseCalendarDate(current.slice(0, 10));
  const lower =
    typeof min === "string" ? parseCalendarDate(min.slice(0, 10)) : undefined;
  const upper =
    typeof max === "string" ? parseCalendarDate(max.slice(0, 10)) : undefined;
  function change(next: string) {
    setInternal(next);
    onValueChange?.(next);
  }
  useEffect(() => {
    const form = input.current?.form;
    const reset = () => setInternal(defaultValue);
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, [defaultValue]);
  return (
    <div className="flex min-w-0 items-center gap-2">
      <Input
        {...props}
        ref={input}
        id={id ?? generated}
        type={type}
        min={min}
        max={max}
        disabled={disabled}
        value={current}
        onChange={(e) => change(e.target.value)}
        className={cn(
          "min-h-11 min-w-0 flex-1 rounded-xl [&::-webkit-calendar-picker-indicator]:hidden",
          className,
        )}
      />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            disabled={disabled}
            aria-label="Open calendar"
            className="size-11 shrink-0 rounded-xl"
          >
            <CalendarIcon aria-hidden="true" className="size-4" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0">
          <Calendar
            mode="single"
            selected={selected}
            defaultMonth={selected}
            captionLayout="dropdown"
            startMonth={parseCalendarDate(
              `${String(Math.min(1900, selected?.getFullYear() ?? 1900)).padStart(4, "0")}-01-01`,
            )}
            endMonth={
              new Date(Math.max(2100, selected?.getFullYear() ?? 2100), 11)
            }
            disabled={[
              ...(lower ? [{ before: lower }] : []),
              ...(upper ? [{ after: upper }] : []),
            ]}
            onSelect={(date) => {
              if (!date) return;
              const day = calendarDateValue(date);
              change(
                type === "datetime-local"
                  ? `${day}T${current.split("T")[1] || "00:00"}`
                  : day,
              );
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
