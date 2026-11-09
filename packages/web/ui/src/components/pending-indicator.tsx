"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cn } from "../lib/utils";
import { Spinner } from "./spinner";

/** Mount for one pending period. Reserve the caller's space immediately, then show feedback only if the wait continues. */
export function PendingIndicator({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children?: ReactNode;
}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timeout = window.setTimeout(() => setVisible(true), 250);
    return () => window.clearTimeout(timeout);
  }, []);

  return (
    <div className={cn("flex items-center justify-center", className)}>
      {visible && (
        <div role="status" aria-label={label}>
          <div aria-hidden="true" className="motion-reduce:[&_*]:animate-none">
            {children ?? <Spinner size="sm" />}
          </div>
        </div>
      )}
    </div>
  );
}
