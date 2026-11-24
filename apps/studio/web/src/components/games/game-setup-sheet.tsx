"use client";
import { RadioGroup, RadioGroupCard } from "@jayantgoyal/web-ui/radio-group";

import { useRef, type ReactNode } from "react";
import { Play, X } from "lucide-react";
import { GameAction } from "./game-action";

import { cn } from "@jayantgoyal/web-ui/lib/utils";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@jayantgoyal/web-ui/sheet";

export type GameSetupPath = "local" | "computer" | "online";

/** Setup confirmations follow the same responsive action convention as the game header. */
export function GameSetupFooter({
  onCancel,
  onConfirm,
  label,
  pending = false,
}: {
  onCancel: () => void;
  onConfirm: () => void;
  label: string;
  pending?: boolean;
}) {
  return (
    <div className="flex justify-end gap-2">
      <GameAction
        icon={X}
        label="Cancel"
        onClick={onCancel}
        disabled={pending}
      />
      <GameAction
        icon={Play}
        label={label}
        onClick={onConfirm}
        disabled={pending}
        variant="default"
      />
    </div>
  );
}

export function GameSetupSheet({
  open,
  onOpenChange,
  title,
  children,
  footer,
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        aria-describedby={undefined}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          opener.current =
            document.activeElement instanceof HTMLElement
              ? document.activeElement
              : null;
          heading.current?.focus({ preventScroll: true });
        }}
        onCloseAutoFocus={(event) => {
          if (!opener.current?.isConnected) return;
          event.preventDefault();
          opener.current.focus({ preventScroll: true });
        }}
        className={cn(
          "application-surface flex h-dvh w-full flex-col gap-0 overflow-hidden p-0 text-foreground sm:max-w-xl",
          className,
        )}
      >
        <SheetHeader className="h-(--application-header-height) shrink-0 justify-center border-b border-border py-0 pr-12 pl-4 text-left sm:pl-6">
          <SheetTitle
            ref={heading}
            tabIndex={-1}
            className="text-sm outline-none sm:text-base"
          >
            {title}
          </SheetTitle>
        </SheetHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
          {children}
        </div>

        {footer ? (
          <div className="border-t border-border/80 bg-background/95 px-6 py-4 backdrop-blur">
            {footer}
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

export function GameSetupPathPicker({
  value,
  onValueChange,
  options,
}: {
  value: GameSetupPath;
  onValueChange: (value: GameSetupPath) => void;
  options: Array<{
    value: GameSetupPath;
    label: string;
    description: string;
    icon: ReactNode;
  }>;
}) {
  return (
    <RadioGroup
      value={value}
      onValueChange={(next) => onValueChange(next as GameSetupPath)}
      className="grid gap-2 sm:grid-cols-3"
      aria-label="Choose how to play"
    >
      {options.map((option) => (
        <RadioGroupCard
          key={option.value}
          value={option.value}
          className="h-auto min-h-24 flex-col items-start justify-start gap-2 rounded-xl p-3 text-left whitespace-normal"
        >
          <span className="flex items-center gap-2 font-semibold">
            {option.icon}
            {option.label}
          </span>
          <span className="text-xs font-normal leading-5 text-muted-foreground">
            {option.description}
          </span>
        </RadioGroupCard>
      ))}
    </RadioGroup>
  );
}
