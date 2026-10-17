import { describe, expect, it } from "vitest";

import {
  APP_BRANDS,
  APP_SOCIAL_PREVIEW_IMAGES,
  formatAppPageTitle,
  PERSON_BRAND,
} from "./index";

describe("web branding", () => {
  it("keeps root titles aligned with the public naming contract", () => {
    expect(APP_BRANDS.portfolio.defaultTitle).toBe(
      "Jayant Goyal | Software Engineer",
    );
    expect(APP_BRANDS.studio.defaultTitle).toBe("Studio | Jayant Goyal");
    expect(APP_BRANDS.admin.defaultTitle).toBe("Admin | Jayant Goyal");
    expect(APP_BRANDS.auth.defaultTitle).toBe("Auth | Jayant Goyal");
    expect(APP_BRANDS.portfolio.defaultTitle).toContain(PERSON_BRAND.name);
    expect(APP_BRANDS.studio.publicName).toBe("Studio");
    expect(APP_BRANDS.admin.publicName).toBe("Admin");
    expect(APP_BRANDS.auth.publicName).toBe("Auth");
  });

  it("formats client page titles consistently", () => {
    expect(formatAppPageTitle("portfolio", "Writing")).toBe(
      "Writing | Jayant Goyal",
    );
    expect(formatAppPageTitle("studio", "UUID Generator")).toBe(
      "UUID Generator | Jayant Goyal",
    );
    expect(formatAppPageTitle("admin", "Users")).toBe("Users | Jayant Goyal");
    expect(formatAppPageTitle("auth", "Sign in")).toBe(
      "Sign in | Jayant Goyal",
    );
  });

  it("uses canonical image routes or screenshots for web link previews", () => {
    for (const [appId, preview] of Object.entries(APP_SOCIAL_PREVIEW_IMAGES)) {
      expect(preview.url).toContain(
        appId === "portfolio"
          ? "/opengraph-image?v="
          : `${appId}-preview.jpg?v=`,
      );
      expect(preview.url).toMatch(/^https:\/\/(?:[a-z]+\.)?jayantgoyal\.com\//);
      expect(preview.width).toBe(1200);
      expect(preview.height).toBe(630);
      expect(preview.type).toBe(
        appId === "portfolio" ? "image/png" : "image/jpeg",
      );
    }
  });
});
