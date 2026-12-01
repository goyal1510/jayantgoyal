import type { ComponentProps } from "react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@jayantgoyal/web-ui/button";
import { cn } from "@jayantgoyal/web-ui/lib/utils";

/** Icon actions retain an accessible name on phones and a visible label on larger screens. */
export function GameAction({
  label,
  icon: Icon,
  className,
  showLabel = false,
  ...props
}: Omit<ComponentProps<typeof Button>, "children"> & {
  label: string;
  icon: LucideIcon;
  showLabel?: boolean;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      {...props}
      aria-label={label}
      title={label}
      className={cn(
        "h-11 min-w-11 shrink-0 gap-2 rounded-lg px-3 sm:h-10",
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-4" />
      <span className={showLabel ? undefined : "sr-only sm:not-sr-only"}>
        {label}
      </span>
    </Button>
  );
}
