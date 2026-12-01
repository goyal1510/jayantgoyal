"use client";
import type { ComponentProps } from "react";
import { usePathname } from "next/navigation";
import { ApplicationShell } from "@jayantgoyal/web-ui/application-shell";

/** Persistent Next layouts must derive editor sizing from the live client route, not initial request headers. */
export function StudioShell(props: ComponentProps<typeof ApplicationShell>) {
  const editor = usePathname().startsWith("/spreadsheet/");
  return (
    <ApplicationShell
      {...props}
      contentClassName={
        editor ? "gap-0 overflow-hidden p-0" : "gap-4 p-4 sm:p-6 lg:p-8 xl:p-10"
      }
      footer={editor ? null : props.footer}
    />
  );
}
