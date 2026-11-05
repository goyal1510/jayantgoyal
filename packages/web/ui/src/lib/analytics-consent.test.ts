import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PRIVACY_COOKIE } from "./privacy-consent";

afterEach(() => vi.unstubAllGlobals());
beforeEach(() => vi.resetModules());

function browser(accepted: boolean) {
  let cookie = `${PRIVACY_COOKIE}=${encodeURIComponent(JSON.stringify({ version: 1, analytics: accepted, savedAt: Date.now() }))}`;
  const scripts: Array<{
    async: boolean;
    dataset: Record<string, string>;
    src: string;
    onload: (() => void) | null;
    remove: ReturnType<typeof vi.fn>;
  }> = [];
  const target: { dataLayer: unknown[][] } = { dataLayer: [] };
  vi.stubGlobal("window", target);
  vi.stubGlobal("location", {
    origin: "https://studio.jayantgoyal.com",
    hostname: "studio.jayantgoyal.com",
    pathname: "/tools",
    protocol: "https:",
  });
  vi.stubGlobal("document", {
    get cookie() {
      return cookie;
    },
    set cookie(value: string) {
      cookie = value;
    },
    title: "Tools",
    referrer: "https://jayantgoyal.com/contact?email=private#token",
    createElement: () => ({
      async: false,
      dataset: {},
      src: "",
      onload: null,
      remove: vi.fn(),
    }),
    head: {
      append: (script: (typeof scripts)[number]) => scripts.push(script),
    },
  });
  return {
    scripts,
    target,
    deny: () => {
      cookie = `${PRIVACY_COOKIE}=${encodeURIComponent(JSON.stringify({ version: 1, analytics: false, savedAt: Date.now() }))}`;
    },
  };
}

describe("analytics consent boundary", () => {
  it("does not append a Google script or queue events when analytics is rejected", async () => {
    const { scripts, target } = browser(false);
    const { applyAnalyticsConsent, recordAnalyticsPageView } = await import(
      "./analytics-consent"
    );
    applyAnalyticsConsent("G-TEST", false);
    recordAnalyticsPageView("G-TEST");
    expect(scripts).toHaveLength(0);
    expect(target.dataLayer).toHaveLength(0);
  });
  it("does not trust a stale accepted component snapshot after withdrawal", async () => {
    const { scripts } = browser(false);
    const { applyAnalyticsConsent } = await import("./analytics-consent");
    applyAnalyticsConsent("G-TEST", true);
    expect(scripts).toHaveLength(0);
  });
  it("initialises only after opt-in, strips URL secrets and does not duplicate scripts on re-acceptance", async () => {
    const { scripts, target } = browser(true);
    const { applyAnalyticsConsent } = await import("./analytics-consent");
    applyAnalyticsConsent("G-TEST", true);
    expect(scripts).toHaveLength(1);
    expect(target.dataLayer).toHaveLength(0);
    scripts[0]?.onload?.();
    const config = target.dataLayer.find((args) => args[0] === "config");
    expect(config?.[2]).toMatchObject({
      page_location: "https://studio.jayantgoyal.com/tools",
      page_referrer: "https://jayantgoyal.com/contact",
      allow_google_signals: false,
      send_page_view: false,
    });
    applyAnalyticsConsent("G-TEST", true);
    expect(scripts).toHaveLength(1);
  });
  it("blocks a stale load callback and subsequent page events after withdrawal", async () => {
    const { scripts, target, deny } = browser(true);
    const { applyAnalyticsConsent, recordAnalyticsPageView } = await import(
      "./analytics-consent"
    );
    const cleanup = applyAnalyticsConsent("G-TEST", true);
    const pending = scripts[0]?.onload;
    deny();
    cleanup?.();
    applyAnalyticsConsent("G-TEST", false);
    pending?.();
    recordAnalyticsPageView("G-TEST");
    expect(target.dataLayer).toHaveLength(0);
    expect(scripts[0]?.remove).toHaveBeenCalled();
    expect(
      (window as unknown as Record<string, unknown>)["ga-disable-G-TEST"],
    ).toBe(true);
  });
});
