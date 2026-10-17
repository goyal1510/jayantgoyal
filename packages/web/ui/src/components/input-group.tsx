import type { ComponentProps } from "react";
import { cn } from "../lib/utils";

/** Groups input adornments while keeping the native input responsible for focus and validation. */
export function InputGroup({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="input-group"
      className={cn(
        "relative flex min-w-0 items-center [&_input]:min-w-0 [&_input]:flex-1",
        className,
      )}
      {...props}
    />
  );
}
