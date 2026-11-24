import { expect, it } from "vitest";
import { blogPostHref } from "./blog-routes";
it("links queue selection to details and editor findings to fields", () => {
  expect(blogPostHref("post-1")).toBe("/portfolio/blog/post-1");
  expect(blogPostHref("post-1", true, "cover_image")).toBe(
    "/portfolio/blog/post-1/edit?field=cover_image",
  );
});
it("keeps IDs inside a path segment and ignores unrecognized focus fields", () => {
  expect(blogPostHref("../../users", true, "delete")).toBe(
    "/portfolio/blog/..%2F..%2Fusers/edit",
  );
});
