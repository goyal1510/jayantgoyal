"use client";

import { useState, type ComponentProps } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Button } from "./button";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "./command";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { cn } from "../lib/utils";

type Choice = { value: string; label: string; disabled?: boolean };

/** Searchable single selection. Form serialization and required validation belong to the containing field. */
export function Combobox({
  options,
  value,
  onValueChange,
  placeholder = "Choose an option",
  className,
  ...props
}: Omit<ComponentProps<typeof Button>, "value" | "onChange"> & {
  options: Choice[];
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          {...props}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn(
            "min-h-11 w-full min-w-0 justify-between rounded-lg font-normal shadow-none",
            className,
          )}
        >
          <span className="truncate">{selected?.label ?? placeholder}</span>
          <ChevronDown
            className="size-4 shrink-0 opacity-50"
            aria-hidden="true"
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0">
        <Command>
          <CommandInput
            placeholder="Search options…"
            aria-label="Search options"
          />
          <CommandList>
            <CommandEmpty>No matching options.</CommandEmpty>
            {options.map((option) => (
              <CommandItem
                key={option.value}
                value={`choice:${option.value}`}
                keywords={[option.label]}
                disabled={option.disabled}
                aria-selected={option.value === value}
                onSelect={() => {
                  onValueChange(option.value);
                  setOpen(false);
                }}
                className="min-h-11"
              >
                <Check
                  aria-hidden="true"
                  className={cn(
                    "size-4 shrink-0",
                    option.value === value ? "opacity-100" : "opacity-0",
                  )}
                />
                {option.label}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
