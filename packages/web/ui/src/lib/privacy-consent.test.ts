import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CONSENT_MAX_AGE,
  hasAnalyticsConsent,
  parsePrivacyConsent,
  privacyCookieDomain,
  PRIVACY_COOKIE,
  savePrivacyConsent,
  clearAnalyticsCookies,
} from "./privacy-consent";

const now = Date.UTC(2026, 10, 5);
const value = (analytics: boolean, savedAt = now) =>
  encodeURIComponent(JSON.stringify({ version: 1, analytics, savedAt }));
afterEach(() => vi.unstubAllGlobals());

describe("anonymous privacy consent", () => {
  it("fails closed for missing, malformed, expired, future and unsupported records", () => {
    for (const raw of [
      "",
      "%oops",
      "null",
      encodeURIComponent(
        JSON.stringify({ version: 2, analytics: true, savedAt: now }),
      ),
      value(true, now + 1),
      value(true, now - CONSENT_MAX_AGE * 1000),
    ])
      expect(parsePrivacyConsent(raw, now)).toBeNull();
  });
  it("preserves both explicit choices", () => {
    expect(parsePrivacyConsent(value(true), now)?.analytics).toBe(true);
    expect(parsePrivacyConsent(value(false), now)?.analytics).toBe(false);
  });
  it("shares only the exact production domain family", () => {
    expect(privacyCookieDomain("auth.jayantgoyal.com")).toBe("jayantgoyal.com");
    for (const host of [
      "localhost",
      "preview.vercel.app",
      "eviljayantgoyal.com",
      "jayantgoyal.com.attacker.test",
    ])
      expect(privacyCookieDomain(host)).toBeNull();
  });
  it("requires live opt-in and rejects stale or revoked choices", () => {
    vi.stubGlobal("document", { cookie: "" });
    expect(hasAnalyticsConsent()).toBe(false);
    document.cookie = `${PRIVACY_COOKIE}=${value(true, Date.now())}`;
    expect(hasAnalyticsConsent()).toBe(true);
    document.cookie = `${PRIVACY_COOKIE}=${value(false, Date.now())}`;
    expect(hasAnalyticsConsent()).toBe(false);
  });
  it("does not claim a preference was saved when cookie storage is blocked", () => {
    vi.stubGlobal("document", {
      get cookie() {
        return "";
      },
      set cookie(_value: string) {},
    });
    vi.stubGlobal("location", { hostname: "localhost", protocol: "http:" });
    vi.stubGlobal("window", { dispatchEvent: vi.fn() });
    expect(savePrivacyConsent(true)).toBe(false);
    expect(hasAnalyticsConsent()).toBe(false);
  });
  it("clears analytics cookies without clearing sessions or workspace preferences", () => {
    const writes: string[] = [];
    vi.stubGlobal("document", {
      get cookie() {
        return "_ga=one; _ga_TEST=two; __Secure-jg-session-v1=private; sidebar_state=true";
      },
      set cookie(v: string) {
        writes.push(v);
      },
    });
    vi.stubGlobal("location", {
      hostname: "studio.jayantgoyal.com",
      protocol: "https:",
    });
    clearAnalyticsCookies();
    expect(writes.length).toBeGreaterThan(0);
    expect(
      writes.every((v) => v.startsWith("_ga=") || v.startsWith("_ga_TEST=")),
    ).toBe(true);
    expect(writes.some((v) => v.includes("Domain=jayantgoyal.com"))).toBe(true);
  });
});
