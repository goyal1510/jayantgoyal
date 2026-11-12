"use client";

import { useEffect, useRef } from "react";
import { toast } from "@jayantgoyal/web-ui/sonner";

import type { AuthActionState } from "@/lib/auth/action-support";

/** Show the result of an Auth action through the application's shared toaster. */
export function notifyAuthResult({ error, success }: AuthActionState) {
  if (error) toast.error(error);
  else if (success) toast.success(success);
}

/** Notify once per result object, including consecutive submissions with the same message. */
export function ActionToast({ state }: { state: AuthActionState }) {
  const lastResult = useRef<AuthActionState | null>(null);

  useEffect(() => {
    if (lastResult.current === state) return;
    lastResult.current = state;
    notifyAuthResult(state);
  }, [state]);

  return null;
}

/** Consume the fixed success flag set by the password reset redirect. */
export function PasswordChangedToast() {
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("message") !== "password_changed") return;

    url.searchParams.delete("message");
    window.history.replaceState(null, "", url);
    notifyAuthResult({
      success: "Password updated. Sign in with your new password.",
    });
  }, []);

  return null;
}
