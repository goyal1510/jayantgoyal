import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";

export function SecuritySection({
  title,
  description,
  status,
  action,
  initiallyOpen,
  children,
}: {
  title: string;
  description: string;
  status?: string;
  action: string;
  initiallyOpen?: boolean;
  children: ReactNode;
}) {
  return (
    <details className="group" open={initiallyOpen}>
      <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-4 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring sm:px-5 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1 basis-52">
          <span className="block font-semibold">{title}</span>
          <span className="mt-1 block text-sm text-muted-foreground">
            {description}
          </span>
        </span>
        <span className="flex items-center gap-3 text-sm">
          {status && <span className="text-muted-foreground">{status}</span>}
          <span className="inline-flex min-h-9 items-center gap-2 rounded-md border px-3 font-medium group-hover:bg-accent">
            {action}
            <ChevronDown
              className="size-4 group-open:rotate-180"
              aria-hidden="true"
            />
          </span>
        </span>
      </summary>
      <div className="border-t px-4 py-4 sm:px-5">{children}</div>
    </details>
  );
}
