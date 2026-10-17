"use client";

import * as AlertDialog from "@radix-ui/react-alert-dialog";
import { useRef, useState } from "react";
import { Button } from "./button";

/** Confirms a destructive operation; failed saves stay open and pending saves cannot be dismissed or repeated. */
export function ConfirmDialog({
  title,
  description,
  actionLabel = "Delete",
  onConfirm,
  onClose,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onConfirm: () => Promise<boolean | void>;
  onClose: () => void;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const returnFocus = useRef<HTMLElement | null>(null);
  const inFlight = useRef(false);
  async function confirm() {
    if (inFlight.current) return;
    inFlight.current = true;
    setPending(true);
    setError("");
    try {
      if ((await onConfirm()) === false) {
        setError("Unable to complete this action. Please try again.");
      } else {
        onClose();
      }
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to complete this action.",
      );
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }
  return (
    <AlertDialog.Root
      open
      onOpenChange={(open) => {
        if (!open && !inFlight.current) onClose();
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <AlertDialog.Content
          className="fixed left-1/2 top-1/2 z-50 grid w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 gap-4 rounded-2xl border bg-background p-6 text-foreground shadow-lg"
          aria-busy={pending}
          onOpenAutoFocus={() => {
            if (document.activeElement instanceof HTMLElement)
              returnFocus.current = document.activeElement;
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            const element = returnFocus.current;
            requestAnimationFrame(() => {
              if (element?.isConnected) element.focus();
            });
          }}
          onEscapeKeyDown={(event) => {
            if (inFlight.current) event.preventDefault();
          }}
        >
          <AlertDialog.Title className="text-lg font-semibold">
            {title}
          </AlertDialog.Title>
          <AlertDialog.Description className="text-sm leading-6 text-muted-foreground">
            {description}
          </AlertDialog.Description>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <AlertDialog.Cancel asChild>
              <Button variant="outline" disabled={pending}>
                Cancel
              </Button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild>
              <Button
                variant="destructive"
                disabled={pending}
                onClick={(event) => {
                  event.preventDefault();
                  void confirm();
                }}
              >
                {pending ? "Working…" : actionLabel}
              </Button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
