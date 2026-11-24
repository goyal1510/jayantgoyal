import { beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  authorize: vi.fn(),
  capabilities: vi.fn(),
  read: vi.fn(),
}));
vi.mock("./access", () => ({
  ADMIN_CAPABILITIES: {
    portfolioRead: "portfolio.content.read",
    portfolioCreate: "portfolio.content.create",
    portfolioUpdate: "portfolio.content.update",
    portfolioDelete: "portfolio.content.delete",
  },
  authorizeAdminCapability: mocks.authorize,
}));
vi.mock("@jayantgoyal/web-auth/authorization", () => ({
  listMyCapabilities: mocks.capabilities,
}));
vi.mock("./content-data", () => ({ readBlogPost: mocks.read }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
  notFound: () => {
    throw new Error("not-found");
  },
}));
import { loadBlogPost, readBlogAccess } from "./blog-access";
const id = "01a19b88-d8bd-7c61-a6de-b7959690a288";
beforeEach(() => {
  vi.clearAllMocks();
  mocks.authorize.mockResolvedValue({ authorized: true, supabase: {} });
  mocks.capabilities.mockResolvedValue({
    capabilities: ["portfolio.content.read"],
    error: null,
  });
  mocks.read.mockResolvedValue({ id, title: "A draft" });
});
it("gives a viewer details without mutation permissions", async () => {
  const result = await loadBlogPost(id);
  expect(result.permissions).toEqual({
    canCreate: false,
    canUpdate: false,
    canDelete: false,
  });
  expect(result.post.title).toBe("A draft");
  expect(mocks.authorize).toHaveBeenCalledWith("portfolio.content.read");
});
it("evaluates create, update and delete independently", async () => {
  mocks.capabilities.mockResolvedValue({
    capabilities: ["portfolio.content.read", "portfolio.content.update"],
    error: null,
  });
  expect((await readBlogAccess()).permissions).toEqual({
    canCreate: false,
    canUpdate: true,
    canDelete: false,
  });
});
it("rejects denied readers before querying articles", async () => {
  mocks.authorize.mockResolvedValue({ authorized: false, status: 403 });
  await expect(loadBlogPost(id)).rejects.toThrow("redirect:/unauthorized");
  expect(mocks.read).not.toHaveBeenCalled();
  expect(mocks.capabilities).not.toHaveBeenCalled();
});
it("redirects anonymous requests to Auth entry", async () => {
  mocks.authorize.mockResolvedValue({ authorized: false, status: 401 });
  await expect(loadBlogPost(id)).rejects.toThrow("redirect:/welcome");
  expect(mocks.read).not.toHaveBeenCalled();
});
it("fails closed when capability lookup fails", async () => {
  mocks.capabilities.mockResolvedValue({
    capabilities: ["portfolio.content.update"],
    error: "Unavailable",
  });
  await expect(loadBlogPost(id)).rejects.toThrow(
    "Unable to verify blog permissions",
  );
  expect(mocks.read).not.toHaveBeenCalled();
});
it("rejects invalid IDs without attempting a database read", async () => {
  await expect(loadBlogPost("not-an-id")).rejects.toThrow("not-found");
  expect(mocks.read).not.toHaveBeenCalled();
});
it("returns not found for an unavailable article", async () => {
  mocks.read.mockResolvedValue(null);
  await expect(loadBlogPost(id)).rejects.toThrow("not-found");
});
it("does not hide database failures behind a not-found response", async () => {
  mocks.read.mockRejectedValue(new Error("Database unavailable"));
  await expect(loadBlogPost(id)).rejects.toThrow("Database unavailable");
});
