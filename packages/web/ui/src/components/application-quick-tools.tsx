"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";

import { cn } from "../lib/utils";
import { Button } from "./button";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";

export interface ApplicationQuickTool {
  id: string;
  label: string;
  icon: ReactNode;
  content: ReactNode;
}

/** Keeps the rail available and the selected panel mounted during its close animation. */
export function ApplicationQuickTools({
  tools,
}: {
  tools?: readonly ApplicationQuickTool[];
}) {
  const panelId = useId();
  const opener = useRef<HTMLButtonElement | null>(null);
  const [selectedId, setSelectedId] = useState<string>();
  const [open, setOpen] = useState(false);
  const selectedTool = tools?.find(({ id }) => id === selectedId);
  const expanded = open && Boolean(selectedTool);

  if (!tools?.length) return null;

  function close() {
    setOpen(false);
    opener.current?.focus({ preventScroll: true });
  }

  function selectTool(id: string, trigger: HTMLButtonElement) {
    opener.current = trigger;
    if (expanded && selectedId === id) {
      close();
    } else {
      setSelectedId(id);
      setOpen(true);
    }
  }

  return (
    <>
      <div
        id={panelId}
        inert={!expanded}
        aria-hidden={!expanded}
        data-open={expanded}
        className="absolute inset-y-0 right-[var(--application-quick-tools-width)] z-10 flex w-0 max-w-[calc(100%_-_var(--application-quick-tools-width))] shrink-0 justify-end overflow-hidden transition-[width] duration-300 ease-in-out data-[open=true]:w-80 data-[open=true]:shadow-xl motion-reduce:transition-none lg:static lg:data-[open=true]:shadow-none"
      >
        {selectedTool && (
          <QuickToolPanel
            key={selectedTool.id}
            tool={selectedTool}
            open={expanded}
            close={close}
          />
        )}
      </div>
      <nav
        aria-label="Quick tools"
        className="flex w-[var(--application-quick-tools-width)] shrink-0 flex-col items-center gap-2 overflow-y-auto border-l border-border bg-sidebar px-1 py-2"
      >
        {tools.map((tool) => {
          const active = expanded && tool.id === selectedId;
          return (
            <Tooltip key={tool.id}>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className={cn(
                    "rounded-lg",
                    active &&
                      "bg-sidebar-accent text-sidebar-accent-foreground",
                  )}
                  aria-label={tool.label}
                  aria-expanded={active}
                  aria-controls={panelId}
                  onClick={(event) => selectTool(tool.id, event.currentTarget)}
                >
                  {tool.icon}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="left">{tool.label}</TooltipContent>
            </Tooltip>
          );
        })}
      </nav>
    </>
  );
}

function QuickToolPanel({
  tool,
  open,
  close,
}: {
  tool: ApplicationQuickTool;
  open: boolean;
  close: () => void;
}) {
  const title = useRef<HTMLHeadingElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (open) title.current?.focus({ preventScroll: true });
  }, [open]);

  return (
    <aside
      aria-labelledby={titleId}
      data-open={open}
      className="flex w-80 max-w-[calc(100vw_-_var(--application-quick-tools-width))] shrink-0 translate-x-6 flex-col border-l border-border bg-background transition-transform duration-300 ease-in-out data-[open=true]:translate-x-0 motion-reduce:transition-none"
      onKeyDown={(event) => {
        if (event.key === "Escape" && !event.defaultPrevented) {
          event.stopPropagation();
          close();
        }
      }}
    >
      <div className="flex min-h-12 shrink-0 items-center justify-between gap-2 border-b px-3">
        <h2
          ref={title}
          id={titleId}
          tabIndex={-1}
          className="flex min-w-0 items-center gap-2 text-sm font-semibold outline-none"
        >
          {tool.label}
        </h2>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Close Quick tools"
          title="Close Quick tools"
          onClick={close}
        >
          <X aria-hidden="true" />
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain p-4">
        {tool.content}
      </div>
    </aside>
  );
}

export function QuickToolPreview({ children }: { children: ReactNode }) {
  return (
    <div className="space-y-2 rounded-xl border border-dashed bg-muted/30 p-4">
      <p className="text-xs font-medium text-muted-foreground">Preview</p>
      <p className="text-sm leading-relaxed">{children}</p>
    </div>
  );
}
