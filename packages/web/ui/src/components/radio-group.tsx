"use client";

import * as RadioPrimitive from "@radix-ui/react-radio-group";
import type { ComponentProps } from "react";
import { cn } from "../lib/utils";

export function RadioGroup({
  className,
  ...props
}: ComponentProps<typeof RadioPrimitive.Root>) {
  return (
    <RadioPrimitive.Root className={cn("grid gap-2", className)} {...props} />
  );
}

/** Card-shaped exclusive choice with radio semantics and arrow-key navigation. */
export function RadioGroupCard({
  className,
  ...props
}: ComponentProps<typeof RadioPrimitive.Item>) {
  return (
    <RadioPrimitive.Item
      className={cn(
        "flex min-h-11 min-w-0 items-center gap-2 rounded-xl border border-input bg-background p-3 text-left text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 data-[state=checked]:border-primary data-[state=checked]:bg-primary/10",
        className,
      )}
      {...props}
    />
  );
}
