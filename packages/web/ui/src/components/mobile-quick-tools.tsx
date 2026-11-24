"use client";

import { useRef, useState } from "react";
import { Wrench } from "lucide-react";
import type { ApplicationQuickTool } from "./application-quick-tools";
import { Button } from "./button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "./sheet";

/** Keeps existing quick tools reachable without reserving a permanent phone rail. */
export function MobileQuickTools({
  tools,
}: {
  tools: readonly ApplicationQuickTool[];
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [selectedId, setSelectedId] = useState(tools[0]?.id);
  const selected = tools.find((tool) => tool.id === selectedId) ?? tools[0];
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="absolute bottom-4 right-4 z-20 size-11 rounded-full bg-background shadow-sm"
          aria-label="Open quick tools"
          title="Quick tools"
        >
          <Wrench aria-hidden="true" className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent
        aria-describedby={undefined}
        className="w-full gap-0 overflow-hidden sm:max-w-md"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          heading.current?.focus();
        }}
      >
        <SheetHeader className="h-[var(--application-header-height)] shrink-0 justify-center border-b px-5 py-0 pr-12">
          <SheetTitle ref={heading} tabIndex={-1} className="outline-none">
            Quick Tools
          </SheetTitle>
        </SheetHeader>
        <nav
          aria-label="Choose quick tool"
          className="flex shrink-0 flex-wrap gap-2 border-b p-3"
        >
          {tools.map((tool) => (
            <Button
              key={tool.id}
              variant={tool.id === selected?.id ? "secondary" : "ghost"}
              size="sm"
              className="min-h-11"
              aria-pressed={tool.id === selected?.id}
              onClick={() => setSelectedId(tool.id)}
            >
              {tool.icon}
              <span>{tool.label}</span>
            </Button>
          ))}
        </nav>
        <div className="min-h-0 flex-1 overflow-y-auto p-4" key={selected?.id}>
          <h2 className="mb-4 text-base font-semibold">{selected?.label}</h2>
          {selected?.content}
        </div>
      </SheetContent>
    </Sheet>
  );
}
