"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@jayantgoyal/web-ui/button";
import { QuickToolHeaderActions } from "@jayantgoyal/web-ui/application-quick-tools";

export function QuickToolSignIn({ children }: { children: string }) {
  const pathname = usePathname();
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{children}</p>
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
