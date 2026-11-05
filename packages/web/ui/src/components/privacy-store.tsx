"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  parsePrivacyConsent,
  PRIVACY_CHANGE_EVENT,
  readPrivacyCookie,
} from "../lib/privacy-consent";

function subscribe(listener: () => void) {
  window.addEventListener(PRIVACY_CHANGE_EVENT, listener);
  window.addEventListener("focus", listener);
  document.addEventListener("visibilitychange", listener);
  // Cookies have no cross-subdomain change event. Re-check visible sibling tabs too.
  const interval = window.setInterval(() => {
    if (document.visibilityState === "visible") listener();
  }, 2000);
  return () => {
    window.removeEventListener(PRIVACY_CHANGE_EVENT, listener);
    window.removeEventListener("focus", listener);
    document.removeEventListener("visibilitychange", listener);
    window.clearInterval(interval);
  };
}

const serverSnapshot = () => null;

/** Server rendering stays neutral; browser choices become visible after hydration. */
export function usePrivacyConsent() {
  const raw = useSyncExternalStore(
    subscribe,
    readPrivacyCookie,
    serverSnapshot,
  );
  const consent = useMemo(() => parsePrivacyConsent(raw ?? ""), [raw]);
  return { consent, ready: raw !== null };
}
