"use client";

import { useFormStatus } from "react-dom";

import { Button } from "@jayantgoyal/web-ui/button";

export function SubmitButton({
  idleLabel,
  pendingLabel = "Please wait...",
  variant,
}: {
  idleLabel: string;
  pendingLabel?: string;
  variant?:
    | "default"
    | "outline"
    | "secondary"
    | "ghost"
    | "link"
    | "destructive";
}) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      className="h-12 w-full rounded-xl"
      variant={variant}
      disabled={pending}
    >
      {pending ? pendingLabel : idleLabel}
    </Button>
  );
}
