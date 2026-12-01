import { beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  authorize: vi.fn(),
  read: vi.fn(),
  save: vi.fn(),
}));
vi.mock("@/lib/access", () => ({ authorizeAdminCapability: mocks.authorize }));
vi.mock("@/lib/user-permissions.server", () => ({
  readUserPermissions: mocks.read,
  saveUserPermissions: mocks.save,
}));
import { GET, PATCH } from "./route";
const body = {
  user_id: "00000000-0000-4000-8000-000000000001",
  revision: "a".repeat(64),
  changes: [{ key: "studio.files.read", effect: "deny" }],
};
const request = (input: unknown = body, origin = "https://admin.test") =>
  new Request("https://admin.test/api/access-control/users", {
    method: "PATCH",
    headers: { origin, "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
beforeEach(() => {
  vi.clearAllMocks();
  mocks.authorize.mockResolvedValue({
    authorized: true,
    supabase: {},
    user: { id: "verified" },
  });
  mocks.save.mockResolvedValue({
    data: { rows: [], revision: "new" },
    error: null,
  });
  mocks.read.mockResolvedValue({
    data: { rows: [], revision: "loaded" },
    error: null,
  });
});
it("denies cross-origin writes and unauthenticated users", async () => {
  expect((await PATCH(request(body, "https://evil.test"))).status).toBe(403);
  mocks.authorize.mockResolvedValue({
    authorized: false,
    status: 401,
    error: "Unauthorized",
  });
  expect((await PATCH(request())).status).toBe(401);
  expect(mocks.save).not.toHaveBeenCalled();
});
it("ignores supplied actor fields and binds writes to authorized server client", async () => {
  expect((await PATCH(request({ ...body, actor_id: "forged" }))).status).toBe(
    200,
  );
  expect(mocks.authorize).toHaveBeenCalledWith("admin.access.manage");
  expect(mocks.save).toHaveBeenCalledWith({}, body);
});
it.each([
  ["40001", 409],
  ["42501", 403],
  ["22023", 400],
  ["XX000", 503],
])("maps %s safely", async (code, status) => {
  mocks.save.mockResolvedValue({
    data: null,
    error: { code, message: "secret SQL" },
  });
  const response = await PATCH(request());
  expect(response.status).toBe(status);
  expect(await response.text()).not.toContain("secret SQL");
});
it("validates target IDs and serves uncached snapshots", async () => {
  expect(
    (
      await GET(
        new Request("https://admin.test/api/access-control/users?user=bad"),
      )
    ).status,
  ).toBe(400);
  const response = await GET(
    new Request(
      "https://admin.test/api/access-control/users?user=" + body.user_id,
    ),
  );
  expect(response.headers.get("cache-control")).toBe("private, no-store");
});
