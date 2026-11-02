import { describe, expect, it } from "vitest";
import {
  buildPersonJsonLd,
  buildCaseStudyJsonLd,
  normalizeSeoDate,
  serializeJsonLd,
} from "./structured-data";
import { PERSON_NAME, SITE_URL } from "./config";

describe("public SEO serialization", () => {
  it("connects case studies to the author and resolves relative images without invented dates", () => {
    const study = buildCaseStudyJsonLd({
      id: "portfolio",
      title: "Portfolio",
      summary: "A CMS-backed portfolio",
      image: "/cover.png",
    });
    expect(study).toMatchObject({
      "@type": "Article",
      mainEntityOfPage: `${SITE_URL}/work/portfolio`,
      image: `${SITE_URL}/cover.png`,
      author: {
        "@id": `${SITE_URL}/#person`,
        name: PERSON_NAME,
        url: `${SITE_URL}/about`,
      },
    });
    expect(study).not.toHaveProperty("datePublished");
    expect(study).not.toHaveProperty("dateModified");
  });
  it("normalizes database timestamps and date-only values to W3C timestamps", () => {
    expect(normalizeSeoDate("2026-10-23 08:24:41.577485+00")).toBe(
      "2026-10-23T08:24:41.577Z",
    );
    expect(normalizeSeoDate("2026-10-23T13:54:41+05:30")).toBe(
      "2026-10-23T08:24:41.000Z",
    );
    expect(normalizeSeoDate("2026-10-23")).toBe("2026-10-23T00:00:00.000Z");
  });
  it.each([
    undefined,
    null,
    "",
    "not-a-date",
    "2026-99-99",
    "2026-10-23T12:00:00",
  ])("omits unknown or ambiguous dates: %s", (input) => {
    expect(normalizeSeoDate(input)).toBeUndefined();
  });
  it("keeps CMS text from escaping the JSON-LD script", () => {
    const value = { name: "</script><script>alert(1)</script>" };
    const serialized = serializeJsonLd(value);
    expect(serialized).not.toContain("<");
    expect(JSON.parse(serialized)).toEqual(value);
  });
  it("uses the canonical identity and supplied professional profile", () => {
    expect(
      buildPersonJsonLd({
        role: "Software Engineer",
        socials: [{ href: "https://github.com/goyal1510" }],
      }),
    ).toMatchObject({
      "@id": `${SITE_URL}/#person`,
      name: PERSON_NAME,
      url: SITE_URL,
      jobTitle: "Software Engineer",
      sameAs: ["https://github.com/goyal1510"],
    });
  });
});
