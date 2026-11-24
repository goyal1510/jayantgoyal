import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
vi.mock("@/components/portfolio/markdown-preview", () => ({
  MarkdownPreview: ({ content }: { content: string }) =>
    createElement("p", null, content),
}));
import { BlogDetail } from "./blog-detail";
import type { BlogPost } from "@/lib/types";
const post: BlogPost = {
  id: "article-1",
  title: "An unpublished article",
  slug: "an-article",
  content: "Private draft content",
  excerpt: "Summary",
  cover_image: null,
  tags: [],
  is_published: false,
  is_visible: true,
  published_at: null,
  created_at: "2026-11-01T00:00:00Z",
  updated_at: "2026-11-01T00:00:00Z",
};
it("shows a viewer the article and findings without editing controls", () => {
  const html = renderToStaticMarkup(
    createElement(BlogDetail, { post, canEdit: false }),
  );
  expect(html).toContain("Private draft content");
  expect(html).toContain("read-only access");
  expect(html).not.toContain("/edit");
  expect(html).not.toContain("<input");
  expect(html).not.toContain("<button");
});
it("gives writers an explicit Edit link and focused checks on the editor route", () => {
  const html = renderToStaticMarkup(
    createElement(BlogDetail, { post, canEdit: true }),
  );
  expect(html).toContain('href="/portfolio/blog/article-1/edit"');
  expect(html).toContain("/portfolio/blog/article-1/edit?field=cover_image");
});
