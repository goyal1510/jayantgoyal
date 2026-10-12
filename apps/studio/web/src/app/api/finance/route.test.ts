import { beforeEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
const mocks = vi.hoisted(() => ({
  user: vi.fn(),
  save: vi.fn(),
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth: { getUser: mocks.user } }),
}));
vi.mock("@/lib/finance/save", () => ({ mutateFinance: mocks.save }));
import { POST } from "./route";
beforeEach(() => {
  vi.resetAllMocks();
  mocks.user.mockResolvedValue({
    data: { user: { id: "owner" } },
    error: null,
  });
  mocks.save.mockResolvedValue(null);
});
it("rejects unauthenticated mutations", async () => {
  mocks.user.mockResolvedValue({
    data: { user: null },
    error: new Error("Expired"),
  });
  expect(
    (
      await POST(
        new NextRequest("http://localhost/api/finance", {
          method: "POST",
          body: "{}",
        }),
      )
    ).status,
  ).toBe(401);
  expect(mocks.save).not.toHaveBeenCalled();
});
it("rejects cross-origin mutations before auth and data access", async () => {
  const r = await POST(
    new NextRequest("http://localhost/api/finance", {
      method: "POST",
      headers: { origin: "https://other.example" },
      body: "{}",
    }),
  );
  expect(r.status).toBe(403);
  expect(mocks.user).not.toHaveBeenCalled();
  expect(mocks.save).not.toHaveBeenCalled();
});
it("uses the verified owner rather than a body owner", async () => {
  await POST(
    new NextRequest("http://localhost/api/finance", {
      method: "POST",
      body: JSON.stringify({
        action: "account.save",
        user_id: "other",
        name: "Board",
      }),
    }),
  );
  expect(mocks.save).toHaveBeenCalledWith(
    expect.anything(),
    "owner",
    expect.anything(),
  );
});
