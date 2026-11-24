"use client";

import { usePathname } from "next/navigation";
import { TriangleAlert } from "lucide-react";
import { Button } from "@jayantgoyal/web-ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@jayantgoyal/web-ui/tooltip";
import { toast } from "@jayantgoyal/web-ui/sonner";

const MESSAGE =
  "You can inspect Portfolio content, but changes and uploads require full access.";

/** Presentation only: live server capabilities and disabled controls still enforce read-only access. */
export function AdminAccessNotice({ readOnly }: { readOnly: boolean }) {
  const pathname = usePathname();
  if (
    !readOnly ||
    !(pathname === "/portfolio" || pathname.startsWith("/portfolio/"))
  )
    return null;
  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            tabIndex={0}
            role="note"
            className="notification-surface hidden h-9 w-48 items-center justify-center gap-2 rounded-md border px-3 text-xs font-medium shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring sm:inline-flex"
            data-tone="warning"
          >
            <TriangleAlert aria-hidden="true" className="size-3.5 shrink-0" />
            Read-only access
          </span>
        </TooltipTrigger>
        <TooltipContent className="max-w-xs">{MESSAGE}</TooltipContent>
      </Tooltip>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="notification-surface h-9 w-8 rounded-md shadow-xs sm:hidden"
        data-tone="warning"
        aria-label="Read-only access. Show details"
        onClick={() =>
          toast.warning("Read-only access", {
            id: "admin-read-only-access",
            description: MESSAGE,
          })
        }
      >
        <TriangleAlert aria-hidden="true" className="size-3.5 shrink-0" />
      </Button>
    </>
  );
}
