"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@jayantgoyal/web-ui/button";
import { QuickToolHeaderActions } from "@jayantgoyal/web-ui/application-quick-tools";
import { QuickToolPanelState } from "./panel-state";

export function QuickToolSignIn({ children }: { children: string }) {
  const pathname = usePathname();
  return (
    <div className="space-y-3">
      <QuickToolPanelState title="Sign-In Required" description={children} />
      <QuickToolHeaderActions>
        <Button asChild size="sm">
          <Link href={`/welcome?redirect=${encodeURIComponent(pathname)}`}>
            Sign in
          </Link>
        </Button>
      </QuickToolHeaderActions>
    </div>
  );
}
