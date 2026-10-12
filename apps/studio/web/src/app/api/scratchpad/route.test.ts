import { beforeEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
const mocks = vi.hoisted(() => ({
  user: vi.fn(),
  read: vi.fn(),
  save: vi.fn(),
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth: { getUser: mocks.user } }),
}));
vi.mock("@/lib/scratchpad/read", () => ({ readBoard: mocks.read }));
vi.mock("@/lib/scratchpad/save", () => ({ mutateBoard: mocks.save }));
import { GET, POST } from "./route";
beforeEach(() => {
  vi.resetAllMocks();
  mocks.user.mockResolvedValue({
    data: { user: { id: "owner" } },
    error: null,
  });
  mocks.read.mockResolvedValue({ cards: [] });
  mocks.save.mockResolvedValue({ data: { id: "card" }, error: null });
});
it("rejects unauthenticated reads and mutations", async () => {
  mocks.user.mockResolvedValue({
    data: { user: null },
    error: new Error("Expired"),
  });
  expect(
    (await GET(new NextRequest("http://localhost/api/scratchpad"))).status,
  ).toBe(401);
  expect(
    (
      await POST(
        new NextRequest("http://localhost/api/scratchpad", {
          method: "POST",
          body: "{}",
        }),
      )
    ).status,
  ).toBe(401);
  expect(mocks.read).not.toHaveBeenCalled();
  expect(mocks.save).not.toHaveBeenCalled();
});
it("rejects cross-origin mutations before auth and data access", async () => {
  const r = await POST(
    new NextRequest("http://localhost/api/scratchpad", {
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
    new NextRequest("http://localhost/api/scratchpad", {
      method: "POST",
      body: JSON.stringify({
        action: "board.create",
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
it("returns a conflict instead of confirming a stale save", async () => {
  mocks.save.mockResolvedValue({ error: { code: "40001" } });
  const r = await POST(
    new NextRequest("http://localhost/api/scratchpad", {
      method: "POST",
      body: "{}",
    }),
  );
  expect(r.status).toBe(409);
  expect(await r.json()).toEqual({
    error: expect.stringContaining("another device"),
  });
});
it("keeps private data out of caches", async () => {
  const r = await GET(new NextRequest("http://localhost/api/scratchpad"));
  expect(r.headers.get("cache-control")).toBe("private, no-store");
});
