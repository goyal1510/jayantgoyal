import { beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  authorize: vi.fn(),
  change: vi.fn(),
  read: vi.fn(),
}));
vi.mock("@/lib/access", () => ({ authorizeAdminCapability: mocks.authorize }));
vi.mock("@/lib/access-control.server", () => ({
  changeAccessControl: mocks.change,
  readAccessCatalog: mocks.read,
}));
import { GET, POST } from "./route";
const body = {
  kind: "role",
  action: "save",
  key: "studio.reader",
  name: "Reader",
  description: "",
  product: "studio",
  capabilities: ["studio.files.read"],
  revision: null,
};
const request = (input: unknown = body, origin = "https://admin.test") =>
  new Request("https://admin.test/api/access-control", {
    method: "POST",
    headers: { "Content-Type": "application/json", origin },
    body: JSON.stringify(input),
  });
beforeEach(() => {
  vi.clearAllMocks();
  mocks.authorize.mockResolvedValue({
    authorized: true,
    supabase: {},
    user: { id: "verified-actor" },
  });
  mocks.change.mockResolvedValue({ data: { key: body.key }, error: null });
  mocks.read.mockResolvedValue({
    data: { roles: [], rules: [], capabilities: [], audit: [] },
    error: null,
  });
});
it("denies cross-origin changes before authorization", async () => {
  expect((await POST(request(body, "https://other.test"))).status).toBe(403);
  expect(mocks.change).not.toHaveBeenCalled();
});
it("requires the management capability, ignoring body actor fields", async () => {
  expect(
    (await POST(request({ ...body, actor_user_id: "forged" }))).status,
  ).toBe(200);
  expect(mocks.authorize).toHaveBeenCalledWith("admin.access.manage");
  expect(mocks.change.mock.calls[0]![1]).not.toHaveProperty("actor_user_id");
});
it("denies viewers before mutation", async () => {
  mocks.authorize.mockResolvedValue({
    authorized: false,
    status: 403,
    error: "Forbidden",
  });
  expect((await POST(request())).status).toBe(403);
  expect(mocks.change).not.toHaveBeenCalled();
});
it("rejects malformed conditions", async () => {
  expect(
    (await POST(request({ ...body, kind: "rule", condition: "sql" }))).status,
  ).toBe(400);
  expect(mocks.change).not.toHaveBeenCalled();
});
it.each([
  ["42501", 403],
  ["40001", 409],
  ["23503", 409],
  ["23514", 400],
  ["XX000", 503],
])("maps %s without leaking SQL", async (code, status) => {
  mocks.change.mockResolvedValue({
    data: null,
    error: { code, message: "Internal SQL secret" },
  });
  const response = await POST(request());
  expect(response.status).toBe(status);
  expect(await response.text()).not.toContain("Internal SQL");
});
it("serves a private live catalog only after read authorization", async () => {
  const response = await GET();
  expect(mocks.authorize).toHaveBeenCalledWith("admin.access.read");
  expect(response.headers.get("cache-control")).toBe("private, no-store");
});
