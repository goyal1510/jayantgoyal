import { describe, expect, it } from "vitest";
import { getFeaturedWork } from "../../lib/portfolio/featured-work";

describe("featured personal projects", () => {
  it("keeps Studio, Admin and Auth visible when employment and the portfolio come first", () => {
    const projects = ["codesync", "portfolio", "studio", "admin", "auth"].map(
      (id) => ({ id }),
    );
    expect(getFeaturedWork(projects).map((project) => project.id)).toEqual([
      "studio",
      "admin",
      "auth",
    ]);
  });
  it("does not substitute another project for an unpublished personal project", () => {
    expect(getFeaturedWork([{ id: "portfolio" }, { id: "studio" }])).toEqual([
      { id: "studio" },
    ]);
  });
});
