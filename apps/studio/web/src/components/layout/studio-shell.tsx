"use client";
import type { ComponentProps } from "react";
import { usePathname } from "next/navigation";
import { StudioMobileQuickTools } from "./studio-mobile-quick-tools";
import { ApplicationShell } from "@jayantgoyal/web-ui/application-shell";

/** Persistent Next layouts must derive editor sizing from the live client route, not initial request headers. */
export function StudioShell(props: ComponentProps<typeof ApplicationShell>) {
  const pathname = usePathname();
  const editor = pathname.startsWith("/spreadsheet/");
  const fuelCalculator =
    pathname === "/tools/calculators/fuel-density-calculator";
  return (
    <ApplicationShell
      {...props}
      className={`studio-shell ${props.className ?? ""}`}
      header={
        <div className="studio-header relative shrink-0">
          {props.header}
          <StudioMobileQuickTools tools={props.quickTools} />
        </div>
      }
      contentClassName={
        editor
          ? "gap-0 overflow-hidden p-0"
          : fuelCalculator
            ? "gap-2 p-2 sm:gap-4 sm:p-6 lg:p-8 xl:p-10"
            : "gap-3 p-3 sm:gap-4 sm:p-6 lg:p-8 xl:p-10"
      }
      footer={editor ? null : props.footer}
    />
  );
}
