"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@jayantgoyal/web-ui/button";

export function QuickToolSignIn({ children }: { children: string }) {
  const pathname = usePathname();
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{children}</p>
      <Button asChild size="sm">
        <Link href={`/welcome?redirect=${encodeURIComponent(pathname)}`}>
          Sign in
        </Link>
      </Button>
    </div>
  );
}
