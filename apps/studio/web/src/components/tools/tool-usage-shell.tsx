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
    <div className="space-y-4">
      <CompactPageHeader
        title={tool.title}
        actions={<ToolFavoriteButton toolId={tool.id} />}
      />
      {children}
    </div>
  );
}
