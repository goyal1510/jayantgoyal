import { beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ load: vi.fn(), access: vi.fn() }));
vi.mock("@/lib/blog-access", () => ({
  loadBlogPost: mocks.load,
  readBlogAccess: mocks.access,
}));
vi.mock("@/components/blog/blog-editor", () => ({ BlogEditor: () => null }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
}));
import EditBlogPostPage from "./[id]/edit/page";
import NewBlogPostPage from "./new/page";
beforeEach(() => {
  vi.clearAllMocks();
  mocks.load.mockResolvedValue({
    post: { id: "article-1" },
    permissions: { canUpdate: false },
  });
  mocks.access.mockResolvedValue({ permissions: { canCreate: false } });
});
it("sends a viewer following an edit link to the read-only detail page", async () => {
  await expect(
    EditBlogPostPage({
      params: Promise.resolve({ id: "article-1" }),
      searchParams: Promise.resolve({ field: "content" }),
    }),
  ).rejects.toThrow("redirect:/portfolio/blog/article-1");
});
it("does not render the creation page without create permission", async () => {
  await expect(NewBlogPostPage()).rejects.toThrow("redirect:/portfolio/blog");
});
it("renders an editor only after the update check passes", async () => {
  mocks.load.mockResolvedValue({
    post: { id: "article-1" },
    permissions: { canUpdate: true },
  });
  const page = await EditBlogPostPage({
    params: Promise.resolve({ id: "article-1" }),
    searchParams: Promise.resolve({ field: "content" }),
  });
  expect(page.props.post.id).toBe("article-1");
  expect(page.props.focusField).toBe("content");
});
