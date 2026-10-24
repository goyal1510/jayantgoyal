import { describe, expect, it } from "vitest";
import type { TextContent, TextItem } from "react-pdf";

import { buildResumeReadingBlocks } from "./resume-reading-content";

function item(str: string, x: number, y: number, height = 10): TextItem {
  return {
    str,
    transform: [1, 0, 0, 1, x, y],
    height,
    width: str.length * 5,
    dir: "ltr",
    fontName: "font",
    hasEOL: false,
  };
}

function content(items: TextItem[]): TextContent {
  return { items, styles: {}, lang: "en" };
}

describe("mobile résumé text extraction", () => {
  it("retains headings and joins wrapped paragraphs and bullet continuations", () => {
    const blocks = buildResumeReadingBlocks(
      content([
        item("NAME", 200, 750, 16),
        item("SUMMARY", 40, 710, 13),
        item("First paragraph", 40, 690),
        item("continues here.", 40, 678),
        item("Role and company", 40, 650, 10.5),
        item("●", 60, 630),
        item("First achievement", 80, 630),
        item("wraps naturally.", 80, 618),
        item("● Next achievement.", 60, 604),
        item("Languages: TypeScript", 40, 570),
        item("Frameworks: React", 40, 550),
      ]),
      [],
    );
    expect(
      blocks.map(({ kind, runs }) => [
        kind,
        runs.map(({ text }) => text).join(" "),
      ]),
    ).toEqual([
      ["title", "NAME"],
      ["heading", "SUMMARY"],
      ["paragraph", "First paragraph continues here."],
      ["subheading", "Role and company"],
      ["bullet", "First achievement wraps naturally."],
      ["bullet", "Next achievement."],
      ["field", "Languages: TypeScript"],
      ["field", "Frameworks: React"],
    ]);
  });

  it("preserves safe annotated links and rejects executable or malformed URLs", () => {
    const links = [
      "https://example.com",
      "mailto:hello@example.com",
      "tel:+12345",
      "javascript:alert(1)",
      "invalid",
    ];
    const blocks = buildResumeReadingBlocks(
      content(links.map((_, index) => item("Link", 40, 700 - index * 20))),
      links.map((url, index) => ({
        url,
        rect: [40, 698 - index * 20, 60, 710 - index * 20],
      })),
    );
    expect(blocks.map(({ runs }) => runs[0]?.href)).toEqual([
      ...links.slice(0, 3),
      undefined,
      undefined,
    ]);
  });

  it("separates right-column dates from their role and ignores empty marked content", () => {
    const blocks = buildResumeReadingBlocks(
      {
        items: [
          { type: "beginMarkedContent", id: "fixture" },
          item("2025–Present", 450, 700.1),
          item("Engineer", 40, 700),
          item(" ", 100, 700),
        ],
        styles: {},
        lang: "en",
      },
      [],
    );
    expect(
      blocks.map(({ kind, runs }) => [
        kind,
        runs.map(({ text }) => text).join(" "),
      ]),
    ).toEqual([
      ["paragraph", "Engineer"],
      ["metadata", "2025–Present"],
    ]);
    expect(buildResumeReadingBlocks(content([]), [])).toEqual([]);
  });

  it("keeps tightly spaced skill categories separate while joining their wrapped values", () => {
    const blocks = buildResumeReadingBlocks(
      content([
        item("Languages:", 40, 140),
        item("TypeScript, SQL", 95, 140),
        item("Frontend:", 40, 126),
        item("React, Next.js", 90, 126),
        item("Backend & Data:", 40, 112),
        item("PostgreSQL, Supabase", 120, 112),
        item("REST APIs", 120, 100),
      ]),
      [],
    );
    expect(
      blocks.map(({ kind, runs }) => [
        kind,
        runs.map(({ text }) => text).join(" "),
      ]),
    ).toEqual([
      ["field", "Languages: TypeScript, SQL"],
      ["field", "Frontend: React, Next.js"],
      ["field", "Backend & Data: PostgreSQL, Supabase REST APIs"],
    ]);
  });
});
