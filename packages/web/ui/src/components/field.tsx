import type { ComponentProps } from "react";
import { cn } from "../lib/utils";

/** Shared field layout; the owning form connects labels, descriptions and errors to its input IDs. */
export function Field({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="field"
      className={cn("grid min-w-0 gap-2", className)}
      {...props}
    />
  );
}

export function FieldDescription({ className, ...props }: ComponentProps<"p">) {
  return (
    <p
      data-slot="field-description"
      className={cn("text-sm leading-5 text-muted-foreground", className)}
      {...props}
    />
  );
}
