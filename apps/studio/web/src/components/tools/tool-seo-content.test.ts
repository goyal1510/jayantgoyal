import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { ToolSeoContent } from "@/components/tools/tool-seo-content";
import { toolSeoContentByPath } from "@/lib/tools/seo-content";
import { getToolByPath } from "@/lib/tools/tools";

const navigation = vi.hoisted(() => ({ pathname: "/tools" }));

vi.mock("next/navigation", () => ({
  usePathname: () => navigation.pathname,
}));

describe("tool reference navigation", () => {
  it("renders the current tool's warning, reference and structured data", () => {
    const paths = [
      "/tools/generators/uuid-generator",
      "/tools/generators/token-generator",
      "/tools/hash-encryption/hash-text",
      "/tools/generators/uuid-generator",
    ];

    for (const pathname of paths) {
      navigation.pathname = pathname;
      const markup = renderToStaticMarkup(
        createElement(ToolSeoContent, { baseUrl: "https://studio.example" }),
      );
      const content = toolSeoContentByPath[pathname];
      const tool = getToolByPath(pathname);
      if (!content || !tool) throw new Error(`Missing tool: ${pathname}`);

      expect(markup).toContain(`${tool.title} reference`);
      expect(markup).toContain(content.considerations);
      const schemas = [
        ...markup.matchAll(
          /<script type="application\/ld\+json">(.*?)<\/script>/g,
        ),
      ].map((match) => JSON.parse(match[1] ?? "null"));
      expect(schemas).toContainEqual(
        expect.objectContaining({
          "@type": "SoftwareApplication",
          name: tool.title,
          url: `https://studio.example${pathname}`,
        }),
      );
      expect(schemas.filter((schema) => schema["@type"] === "FAQPage")).toEqual(
        content.faqs?.length
          ? [
              {
                "@context": "https://schema.org",
                "@type": "FAQPage",
                mainEntity: content.faqs.map((faq) => ({
                  "@type": "Question",
                  name: faq.question,
                  acceptedAnswer: { "@type": "Answer", text: faq.answer },
                })),
              },
            ]
          : [],
      );
    }
  });

  it.each(["/tools", "/tools/generators"])(
    "does not leave a tool reference on %s",
    (pathname) => {
      navigation.pathname = pathname;
      expect(
        renderToStaticMarkup(
          createElement(ToolSeoContent, { baseUrl: "https://studio.example" }),
        ),
      ).toBe("");
    },
  );
});
