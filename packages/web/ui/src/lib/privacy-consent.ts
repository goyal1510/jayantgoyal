import { PERSON_BRAND } from "@jayantgoyal/web-brand";

const PRIVACY_DOMAIN = new URL(PERSON_BRAND.canonicalUrl).hostname;

/** Anonymous browser consent; never contains account or authentication data. */
export const PRIVACY_COOKIE = "jg_privacy_v1";
export const CONSENT_MAX_AGE = 180 * 24 * 60 * 60;
export const PRIVACY_CHANGE_EVENT = "jg:privacy-change";
export const PRIVACY_OPEN_EVENT = "jg:privacy-open";

export interface PrivacyConsent {
  version: 1;
  analytics: boolean;
  savedAt: number;
}

/** Invalid, expired, or future-dated records never enable optional analytics. */
export function parsePrivacyConsent(
  raw: string,
  now = Date.now(),
): PrivacyConsent | null {
  try {
    const value = JSON.parse(
      decodeURIComponent(raw),
    ) as Partial<PrivacyConsent>;
    if (
      value.version !== 1 ||
      typeof value.analytics !== "boolean" ||
      typeof value.savedAt !== "number" ||
      !Number.isFinite(value.savedAt) ||
      value.savedAt > now ||
      value.savedAt <= now - CONSENT_MAX_AGE * 1000
    )
      return null;
    return value as PrivacyConsent;
  } catch {
    return null;
  }
}

/** Only production sibling apps share consent; previews and localhost stay host-only. */
export function privacyCookieDomain(hostname: string): string | null {
  return hostname === PRIVACY_DOMAIN || hostname.endsWith(`.${PRIVACY_DOMAIN}`)
    ? PRIVACY_DOMAIN
    : null;
}

type PrivacyBrowser = Window & { __jgPrivacyDenial?: string };

function readStoredCookie(): string {
  if (typeof document === "undefined") return "";
  try {
    return (
      document.cookie
        .split(";")
        .map((part) => part.trim())
        .find((part) => part.startsWith(`${PRIVACY_COOKIE}=`))
        ?.slice(PRIVACY_COOKIE.length + 1) ?? ""
    );
  } catch {
    return "";
  }
}

export function readPrivacyCookie(): string {
  return (
    (typeof window !== "undefined"
      ? (window as PrivacyBrowser).__jgPrivacyDenial
      : undefined) ?? readStoredCookie()
  );
}

/** Re-check the live cookie at event time so a revoked choice cannot send queued events. */
export function hasAnalyticsConsent(): boolean {
  return parsePrivacyConsent(readPrivacyCookie())?.analytics === true;
}

/** Save for 180 days; report blocked storage instead of claiming the choice persisted. */
export function savePrivacyConsent(analytics: boolean): boolean {
  const consent: PrivacyConsent = {
    version: 1,
    analytics,
    savedAt: Date.now(),
  };
  const encoded = encodeURIComponent(JSON.stringify(consent));
  const domain = privacyCookieDomain(location.hostname);
  let saved = false;
  try {
    document.cookie = `${PRIVACY_COOKIE}=${encoded}; Path=/; Max-Age=${CONSENT_MAX_AGE}; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}${domain ? `; Domain=${domain}` : ""}`;
    saved = readStoredCookie() === encoded;
  } catch {
    /* Privacy storage can be blocked independently of authentication. */
  }
  const browser = window as PrivacyBrowser;
  if (saved) delete browser.__jgPrivacyDenial;
  else
    browser.__jgPrivacyDenial = encodeURIComponent(
      JSON.stringify({ ...consent, analytics: false }),
    );
  if (!saved || !analytics) clearAnalyticsCookies();
  window.dispatchEvent(new Event(PRIVACY_CHANGE_EVENT));
  return saved;
}

/** Remove only Google Analytics cookies, leaving sign-in and workspace storage intact. */
export function clearAnalyticsCookies() {
  const domains: Array<string | null> = [
    null,
    location.hostname,
    privacyCookieDomain(location.hostname),
  ];
  let cookies = "";
  try {
    cookies = document.cookie;
  } catch {
    return;
  }
  for (const part of cookies.split(";")) {
    const name = part.trim().split("=")[0] ?? "";
    if (!/^(_ga(?:_|$)|_gid$|_gat(?:_|$))/.test(name)) continue;
    for (const domain of new Set(domains)) {
      try {
        document.cookie = `${name}=; Path=/; Max-Age=0; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}${domain ? `; Domain=${domain}` : ""}`;
      } catch {
        /* Browser privacy controls may also prevent removal. */
      }
    }
  }
}
