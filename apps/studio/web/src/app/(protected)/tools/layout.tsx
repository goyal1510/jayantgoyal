import type { ReactNode } from "react";
import { ToolUsageShell } from "@/components/tools/tool-usage-shell";
import { ToolSeoContent } from "@/components/tools/tool-seo-content";
import { SITE_URL } from "@/lib/seo/config";

export default function ToolsLayout({ children }: { children: ReactNode }) {
  return (
    <ToolUsageShell>
      {children}
      <ToolSeoContent baseUrl={SITE_URL} />
    </ToolUsageShell>
  );
}
