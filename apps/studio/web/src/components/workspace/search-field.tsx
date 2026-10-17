import type { ComponentProps } from "react";
import { Search } from "lucide-react";
import { Input } from "@jayantgoyal/web-ui/input";
import { cn } from "@jayantgoyal/web-ui/lib/utils";

/** One search surface owns the icon, border and focus ring; native input props preserve filtering and form submission. */
export function SearchField({
  className,
  inputClassName,
  disabled,
  ...props
}: Omit<ComponentProps<typeof Input>, "variant" | "type"> & {
  inputClassName?: string;
}) {
  return (
    <div
      data-slot="search-field"
      className={cn(
        "flex h-11 min-w-0 w-full items-center gap-3 rounded-xl border border-input bg-background px-3 text-foreground focus-within:ring-2 focus-within:ring-inset focus-within:ring-ring",
        className,
      )}
    >
      <Search
        className="pointer-events-none size-4 shrink-0 opacity-60"
        aria-hidden="true"
      />
      <Input
        {...props}
        type="search"
        variant="embedded"
        disabled={disabled}
        className={inputClassName}
      />
    </div>
  );
}
