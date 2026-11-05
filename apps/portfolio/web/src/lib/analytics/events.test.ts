import { afterEach, describe, expect, it, vi } from "vitest";

import {
  compactAnalyticsParameters,
  isPortfolioAnalyticsEvent,
  trackPortfolioEvent,
} from "./events";

afterEach(() => vi.unstubAllGlobals());
describe("Portfolio analytics events", () => {
  it("does not send conversion events without current browser consent", () => {
    const gtag = vi.fn();
    vi.stubGlobal("window", { gtag });
    vi.stubGlobal("document", { cookie: "" });
    trackPortfolioEvent("generate_lead");
    expect(gtag).not.toHaveBeenCalled();
  });
  it("accepts only the intentional conversion event inventory", () => {
    expect(isPortfolioAnalyticsEvent("generate_lead")).toBe(true);
    expect(isPortfolioAnalyticsEvent("select_content")).toBe(true);
    expect(isPortfolioAnalyticsEvent("email_address")).toBe(false);
  });

  it("removes missing values without dropping valid false or zero values", () => {
    expect(
      compactAnalyticsParameters({
        source: "work_case_study",
        item_id: undefined,
        engaged: false,
        position: 0,
      }),
    ).toEqual({
      source: "work_case_study",
      engaged: false,
      position: 0,
    });
  });
});
