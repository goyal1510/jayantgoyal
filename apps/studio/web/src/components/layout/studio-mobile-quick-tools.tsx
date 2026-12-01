"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Wrench } from "lucide-react";
import {
  QuickToolHeaderActionsProvider,
  type ApplicationQuickTool,
} from "@jayantgoyal/web-ui/application-quick-tools";
import { Button } from "@jayantgoyal/web-ui/button";
import { SelectField } from "@jayantgoyal/web-ui/select-field";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@jayantgoyal/web-ui/sheet";

/** Mobile tools overlay the workspace only on request, preserving its full width. */
export function StudioMobileQuickTools({
  tools,
}: {
  tools?: readonly ApplicationQuickTool[];
}) {
  const pathname = usePathname();
  const previousPath = useRef(pathname);
  const content = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [headerActions, setHeaderActions] = useState<HTMLDivElement | null>(
    null,
  );
  const [selectedId, setSelectedId] = useState<string>();
  const selected = tools?.find((tool) => tool.id === selectedId) ?? tools?.[0];
  useEffect(() => {
    if (previousPath.current !== pathname && selected?.closeOnNavigate)
      setOpen(false);
    previousPath.current = pathname;
  }, [pathname, selected?.closeOnNavigate]);
  if (!tools?.length) return null;

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="default"
          size="icon"
          aria-label="Open quick tools"
          className="studio-mobile-quick-tools-trigger fixed right-4 bottom-[calc(env(safe-area-inset-bottom)_+_var(--application-footer-height)_+_0.75rem)] z-30 size-14 rounded-full border border-primary-foreground/10 shadow-lg md:hidden"
        >
          <Wrench className="size-5" aria-hidden="true" />
        </Button>
      </SheetTrigger>
      <SheetContent
        ref={content}
        className="w-full gap-0 sm:max-w-sm"
        aria-describedby={undefined}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          content.current?.querySelector<HTMLButtonElement>("button")?.focus();
        }}
      >
        <QuickToolHeaderActionsProvider value={headerActions}>
          <SheetHeader className="h-[var(--application-header-height)] shrink-0 flex-row items-center justify-between border-b py-0 pr-12">
            <SheetTitle className="sr-only">Quick Tools</SheetTitle>
            <SelectField
              aria-label="Choose a quick tool"
              value={selected?.id}
              onValueChange={setSelectedId}
              className="h-11 min-w-0 flex-1 border-0 bg-transparent px-1 text-base font-semibold shadow-none"
            >
              {tools.map((tool) => (
                <option key={tool.id} value={tool.id}>
                  {tool.label}
                </option>
              ))}
            </SelectField>
            <div
              ref={setHeaderActions}
              className="flex shrink-0 items-center gap-1"
            />
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3">
            {selected?.content}
          </div>
        </QuickToolHeaderActionsProvider>
      </SheetContent>
    </Sheet>
  );
}
