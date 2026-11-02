import { expect, it, vi } from "vitest";
vi.mock("@/lib/blog/queries", () => ({
  getPublishedBlogPosts: vi.fn(async () => [
    { slug: "published", updated_at: "2026-10-23 08:24:41.577485+00" },
    { slug: "unknown-date", updated_at: null },
  ]),
}));
vi.mock("@/lib/portfolio/editorial-server", () => ({
  getEditorialPortfolioData: vi.fn(async () => ({
    work: [
      { id: "published-work", caseStudy: {} },
      { id: "draft-work", caseStudy: null },
    ],
  })),
}));
import sitemap from "./sitemap";

it("only advertises published work and reliable, normalized modification dates", async () => {
  const entries = await sitemap();
  expect(
    entries.find((entry) => entry.url.endsWith("/blog/published"))
      ?.lastModified,
  ).toBe("2026-10-23T08:24:41.577Z");
  expect(
    entries.some((entry) => entry.url.endsWith("/work/published-work")),
  ).toBe(true);
  expect(entries.some((entry) => entry.url.endsWith("/work/draft-work"))).toBe(
    false,
  );
  expect(
    entries.filter((entry) => entry.lastModified !== undefined),
  ).toHaveLength(1);
});
