import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ authorize: vi.fn(), change: vi.fn() }));
vi.mock("@/lib/access", () => ({
  ADMIN_CAPABILITIES: { enter: "admin.console.enter" },
  authorizeAdminCapability: mocks.authorize,
}));
vi.mock("@jayantgoyal/web-auth/access-data", () => ({
  changeProductAccess: mocks.change,
}));
import { PATCH } from "./route";

const actor = "00000000-0000-4000-8000-000000000001";
const target = "00000000-0000-4000-8000-000000000002";
const body = {
  user_id: target,
  product: "studio",
  role: "studio.member",
  expected_revision: null,
};
function request(input: unknown = body, origin = "https://admin.example.test") {
  return new Request("https://admin.example.test/api/users/access", {
    method: "PATCH",
    headers: { "Content-Type": "application/json", origin },
    body: JSON.stringify(input),
  });
}
beforeEach(() => {
  vi.clearAllMocks();
  mocks.authorize.mockResolvedValue({
    authorized: true,
    user: { id: actor },
    supabase: {},
  });
  mocks.change.mockResolvedValue({ data: null, error: null });
});
describe("managed product access API", () => {
  it("binds the actor to the live session, ignoring a forged actor field", async () => {
    const result = await PATCH(request({ ...body, actor_user_id: target }));
    expect(result.status).toBe(200);
    expect(mocks.change).toHaveBeenCalledWith({}, "studio", "grant", {
      p_actor_user_id: actor,
      p_target_user_id: target,
      p_role_key: "studio.member",
      p_expected_updated_at: null,
    });
  });
  it("requires a same-origin mutation", async () => {
    expect((await PATCH(request(body, "https://evil.example"))).status).toBe(
      403,
    );
    expect(mocks.authorize).not.toHaveBeenCalled();
    expect(mocks.change).not.toHaveBeenCalled();
  });
  it("rejects unauthenticated calls before mutation", async () => {
    mocks.authorize.mockResolvedValue({
      authorized: false,
      status: 401,
      error: "Unauthorized",
    });
    expect((await PATCH(request())).status).toBe(401);
    expect(mocks.change).not.toHaveBeenCalled();
  });
  it("blocks self-modification", async () => {
    expect((await PATCH(request({ ...body, user_id: actor }))).status).toBe(
      409,
    );
    expect(mocks.change).not.toHaveBeenCalled();
  });
  it("rejects a mismatched product/role", async () => {
    expect(
      (await PATCH(request({ ...body, role: "admin.full_access" }))).status,
    ).toBe(400);
    expect(mocks.change).not.toHaveBeenCalled();
  });
  it("uses an explicit revoke operation", async () => {
    expect((await PATCH(request({ ...body, role: null }))).status).toBe(200);
    expect(mocks.change.mock.calls[0]?.slice(1, 3)).toEqual([
      "studio",
      "revoke",
    ]);
  });
  it.each([
    ["42501", 403],
    ["40001", 409],
    ["P0002", 400],
    ["XX000", 503],
  ])("maps %s without exposing backend details", async (code, status) => {
    mocks.change.mockResolvedValue({
      data: null,
      error: { code, message: "Internal SQL and connection details" },
    });
    const response = await PATCH(request());
    expect(response.status).toBe(status);
    expect(await response.text()).not.toContain("Internal SQL");
  });
});
