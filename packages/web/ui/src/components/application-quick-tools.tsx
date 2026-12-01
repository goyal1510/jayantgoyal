"use client";

import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { usePathname } from "next/navigation";

import { cn } from "../lib/utils";
import { Button } from "./button";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";

const HeaderActionsContext = createContext<HTMLDivElement | null>(null);

/** Reuses panel actions when an application presents quick tools in a mobile sheet. */
export const QuickToolHeaderActionsProvider = HeaderActionsContext.Provider;

/** Places state-dependent tool actions beside the panel's close control. */
export function QuickToolHeaderActions({ children }: { children: ReactNode }) {
  const target = useContext(HeaderActionsContext);
  return target ? createPortal(children, target) : null;
}

export interface ApplicationQuickTool {
  id: string;
  label: string;
  icon: ReactNode;
  content: ReactNode;
  /** Close the panel after following its internal links; keep the icon rail available. */
  closeOnNavigate?: boolean;
}

/** Keeps the rail available and the selected panel mounted during its close animation. */
export function ApplicationQuickTools({
  tools,
}: {
  tools?: readonly ApplicationQuickTool[];
}) {
  const pathname = usePathname();
  const previousPath = useRef(pathname);
  const panelId = useId();
  const opener = useRef<HTMLButtonElement | null>(null);
  const [selectedId, setSelectedId] = useState<string>();
  const [open, setOpen] = useState(false);
  const selectedTool = tools?.find(({ id }) => id === selectedId);
  const expanded = open && Boolean(selectedTool);

  useEffect(() => {
    const changed = previousPath.current !== pathname;
    previousPath.current = pathname;
    if (changed && selectedTool?.closeOnNavigate) setOpen(false);
  }, [pathname, selectedTool?.closeOnNavigate]);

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
        data-slot="quick-tools-panel"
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
        data-slot="quick-tools-rail"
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
  const [headerActions, setHeaderActions] = useState<HTMLDivElement | null>(
    null,
  );

  useEffect(() => {
    if (open) title.current?.focus({ preventScroll: true });
  }, [open]);

  return (
    <HeaderActionsContext.Provider value={headerActions}>
      <aside
        onClick={(event) => {
          if (
            !tool.closeOnNavigate ||
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey ||
            !(event.target instanceof Element)
          )
            return;
          const link = event.target.closest<HTMLAnchorElement>("a[href]");
          if (
            !link ||
            (link.target && link.target !== "_self") ||
            link.hasAttribute("download")
          )
            return;
          if (
            new URL(link.href, window.location.href).origin ===
            window.location.origin
          )
            close();
        }}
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
            className="min-w-0 flex-1 truncate text-sm font-semibold outline-none"
          >
            {tool.label}
          </h2>
          <div
            ref={setHeaderActions}
            className="flex shrink-0 items-center gap-1"
          />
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
    </HeaderActionsContext.Provider>
  );
}
