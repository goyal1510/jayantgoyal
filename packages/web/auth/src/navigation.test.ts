import { afterEach, expect, it, vi } from "vitest";
import { readAdminNavigationAccess } from "./navigation";

afterEach(() => vi.unstubAllGlobals());

it("discovers Admin only for an authenticated caller with explicit access", async () => {
  const fetcher = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ isAuthenticated: true, hasAdminAccess: true }),
  });
  vi.stubGlobal("fetch", fetcher);
  expect(
    await readAdminNavigationAccess(
      "https://studio.jayantgoyal.com/files",
      new AbortController().signal,
    ),
  ).toBe(true);
  expect(fetcher).toHaveBeenCalledWith(
    new URL("https://auth.jayantgoyal.com/api/apps"),
    expect.objectContaining({ credentials: "include", cache: "no-store" }),
  );
});

it.each([
  { isAuthenticated: false, hasAdminAccess: true },
  { isAuthenticated: true, hasAdminAccess: false },
  { isAuthenticated: "true", hasAdminAccess: true },
  { isAuthenticated: true, hasAdminAccess: "true" },
  null,
])(
  "hides Admin for signed-out or malformed access hints: %j",
  async (payload) => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: true, json: async () => payload }),
    );
    expect(
      await readAdminNavigationAccess(
        "https://studio.jayantgoyal.com",
        new AbortController().signal,
      ),
    ).toBe(false);
  },
);

it("hides Admin when the lookup fails or the menu request is cancelled", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Unavailable")));
  const controller = new AbortController();
  expect(
    await readAdminNavigationAccess(
      "https://studio.jayantgoyal.com",
      controller.signal,
    ),
  ).toBe(false);
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ isAuthenticated: true, hasAdminAccess: true }),
    }),
  );
  controller.abort();
  expect(
    await readAdminNavigationAccess(
      "https://studio.jayantgoyal.com",
      controller.signal,
    ),
  ).toBe(false);
});
