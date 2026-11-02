import { describe, expect, it } from "vitest";
import { canonicalEditorialHref, RETIRED_BLOG_SLUGS } from "./links";

describe("canonical editorial links", () => {
  it.each([
    ["/writing", "/blog"],
    ["/writing/", "/blog/"],
    [
      "/writing/example?source=work#results",
      "/blog/example?source=work#results",
    ],
    ["https://jayantgoyal.com/writing/example", "/blog/example"],
    ["https://www.jayantgoyal.com/writing/example", "/blog/example"],
    ["//jayantgoyal.com/writing/example#proof", "/blog/example#proof"],
  ])("rewrites %s to its direct destination", (input, expected) => {
    expect(canonicalEditorialHref(input)).toBe(expected);
  });

  it("avoids a second redirect for retired articles", () => {
    for (const slug of RETIRED_BLOG_SLUGS) {
      expect(canonicalEditorialHref(`/writing/${slug}?source=old`)).toBe(
        "/blog?source=old",
      );
    }
  });

  it.each([
    undefined,
    "",
    "/blog/example",
    "/writing-tools",
    "#writing",
    "mailto:jayant@example.com",
    "https://example.com/writing/article",
    "https://jayantgoyal.com.example.org/writing/article",
    "https://studio.jayantgoyal.com/writing/article",
    "//example.com/writing/article",
  ])("preserves unrelated destination %s", (input) => {
    expect(canonicalEditorialHref(input)).toBe(input);
  });
});
