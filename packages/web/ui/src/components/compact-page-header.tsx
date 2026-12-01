import type { ReactNode } from "react";

export function CompactPageHeader({
  title,
  actions,
}: {
  title: string;
  actions?: ReactNode;
}) {
  return (
    <header
      data-slot="compact-page-header"
      className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2"
    >
      <h1 className="min-w-0 wrap-break-word text-2xl font-semibold tracking-tight">
        {title}
      </h1>
      {actions && (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      )}
    </header>
  );
}
