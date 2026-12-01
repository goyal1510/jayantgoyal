import { describe, expect, it } from "vitest";

import {
  FEATURED_STUDIO_PRODUCTS,
  STUDIO_PRODUCTS,
  getStudioProduct,
  studioProductDetailHref,
} from "./studio-inventory";

describe("Studio product inventory", () => {
  it("uses unique stable product identifiers and valid launch destinations", () => {
    const ids = STUDIO_PRODUCTS.map((product) => product.id);

    expect(new Set(ids).size).toBe(ids.length);
    expect(
      STUDIO_PRODUCTS.every(
        (product) =>
          product.href.startsWith("/") || product.href.startsWith("https://"),
      ),
    ).toBe(true);
  });

  it("keeps professional blog outside the Studio product catalog", () => {
    expect(getStudioProduct("blog")).toBeUndefined();
  });

  it("keeps retired surfaces out of the product catalog", () => {
    const productIds = STUDIO_PRODUCTS.map((product) => product.id);

    for (const retiredId of [
      "weather",
      "github-stats",
      "custom-calculator",
      "activity-tracker",
    ]) {
      expect(productIds).not.toContain(retiredId);
    }
  });

  it("features an intentional subset and builds public detail routes", () => {
    expect(FEATURED_STUDIO_PRODUCTS.map((product) => product.id)).toEqual([
      "spreadsheet",
      "tech-tools",
      "game-hub",
    ]);
    expect(studioProductDetailHref(getStudioProduct("tech-tools")!)).toBe(
      "/products/tech-tools",
    );
  });
});
