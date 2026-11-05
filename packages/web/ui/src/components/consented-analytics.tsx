"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import {
  applyAnalyticsConsent,
  recordAnalyticsPageView,
} from "../lib/analytics-consent";
import { usePrivacyConsent } from "./privacy-store";

/** No Google script or measurement request is initiated before browser opt-in. */
export function ConsentedAnalytics({
  measurementId,
  excludedPathPrefixes = [],
}: {
  measurementId: string;
  excludedPathPrefixes?: readonly string[];
}) {
  const pathname = usePathname();
  const { consent, ready } = usePrivacyConsent();
  const excluded = excludedPathPrefixes.some(
    (prefix) => pathname === prefix || pathname?.startsWith(`${prefix}/`),
  );
  const allowed = consent?.analytics === true && !excluded;
  useEffect(() => {
    if (ready) return applyAnalyticsConsent(measurementId, allowed);
  }, [allowed, measurementId, ready]);
  useEffect(() => {
    if (allowed) recordAnalyticsPageView(measurementId);
  }, [pathname, measurementId, allowed]);
  return null;
}
