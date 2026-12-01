"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

import { CompactPageHeader } from "@jayantgoyal/web-ui/compact-page-header";
import { ToolFavoriteButton } from "@/components/tools/tool-favorite-button";
import { getToolByPath } from "@/lib/tools/tools";

interface ToolUsageShellProps {
  children: ReactNode;
}

export function ToolUsageShell({ children }: ToolUsageShellProps) {
  const pathname = usePathname();
  const tool = getToolByPath(pathname);
  if (!tool) return <>{children}</>;

  return (
    <div className="studio-tool space-y-3 sm:space-y-4">
      {tool.id === "fuel-density-calculator" ? (
        <header className="flex items-center justify-between gap-2">
          <h1 className="text-base font-semibold tracking-tight sm:text-2xl">
            {tool.title}
          </h1>
          <ToolFavoriteButton toolId={tool.id} size="icon" />
        </header>
      ) : (
        <CompactPageHeader
          title={tool.title}
          actions={<ToolFavoriteButton toolId={tool.id} />}
        />
      )}
      {children}
    </div>
  );
}
