import { clearAnalyticsCookies, hasAnalyticsConsent } from "./privacy-consent";

type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
};
const initialized = new Set<string>();

/** Send sanitised page metadata only for an initialised, currently permitted tracker. */
export function recordAnalyticsPageView(measurementId: string) {
  if (
    !initialized.has(measurementId) ||
    !hasAnalyticsConsent() ||
    (window as unknown as Record<string, unknown>)[
      `ga-disable-${measurementId}`
    ] === true
  )
    return;
  const target = window as AnalyticsWindow;
  const pageLocation = `${location.origin}${location.pathname}`;
  target.gtag?.("set", { page_location: pageLocation });
  target.gtag?.("event", "page_view", {
    page_location: pageLocation,
    page_title: document.title,
  });
}

/** Apply basic-mode consent; pending script callbacks also re-check the current choice. */
export function applyAnalyticsConsent(
  measurementId: string,
  allowed: boolean,
): (() => void) | undefined {
  allowed = allowed && hasAnalyticsConsent();
  const target = window as AnalyticsWindow;
  const flags = window as unknown as Record<string, unknown>;
  flags[`ga-disable-${measurementId}`] = !allowed;
  if (!allowed) {
    if (!hasAnalyticsConsent()) clearAnalyticsCookies();
    return;
  }
  target.dataLayer ??= [];
  target.gtag = (...args) => {
    if (hasAnalyticsConsent()) target.dataLayer?.push(args);
  };
  const grant = () =>
    target.gtag?.("consent", "update", {
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
  if (initialized.has(measurementId)) {
    grant();
    return;
  }
  const script = document.createElement("script");
  script.async = true;
  script.dataset.privacyAnalytics = measurementId;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
  script.onload = () => {
    if (!hasAnalyticsConsent()) return;
    target.gtag?.("consent", "default", {
      analytics_storage: "denied",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    grant();
    target.gtag?.("js", new Date());
    target.gtag?.("config", measurementId, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_expires: 180 * 24 * 60 * 60,
      send_page_view: false,
      page_location: `${location.origin}${location.pathname}`,
      page_referrer: (() => {
        try {
          const url = new URL(document.referrer);
          return `${url.origin}${url.pathname}`;
        } catch {
          return "";
        }
      })(),
    });
    initialized.add(measurementId);
    recordAnalyticsPageView(measurementId);
  };
  document.head.append(script);
  return () => {
    flags[`ga-disable-${measurementId}`] = true;
    script.onload = null;
    if (!initialized.has(measurementId)) script.remove();
  };
}
