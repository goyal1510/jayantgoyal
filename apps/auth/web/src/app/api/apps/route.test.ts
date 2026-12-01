import { beforeEach, afterEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  user: vi.fn(),
  capability: vi.fn(),
  client: vi.fn(),
}));
vi.mock("@jayantgoyal/web-auth/server", () => ({
  createSupabaseRequestClient: mocks.client,
}));
vi.mock("@jayantgoyal/web-auth/authorization", () => ({
  checkCapability: mocks.capability,
}));

import { GET, OPTIONS } from "./route";

const request = (origin = "https://studio.jayantgoyal.com") =>
  new NextRequest("https://auth.jayantgoyal.com/api/apps", {
    headers: { origin, "x-user-id": "untrusted" },
  });

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "public-test-key");
  mocks.client.mockResolvedValue({ auth: { getUser: mocks.user } });
  mocks.user.mockResolvedValue({
    data: { user: { id: "verified" } },
    error: null,
  });
  mocks.capability.mockResolvedValue({ allowed: false, error: null });
});
afterEach(() => vi.unstubAllEnvs());

it.each([
  "https://studio.jayantgoyal.com",
  "https://jayantgoyal.com",
  "https://www.jayantgoyal.com",
  "https://admin.jayantgoyal.com",
  "https://auth.jayantgoyal.com",
  "http://localhost:3000",
])("allows exact app origin %s without caching identity", async (origin) => {
  const response = await GET(request(origin));
  expect(response.status).toBe(200);
  expect(response.headers.get("Access-Control-Allow-Origin")).toBe(origin);
  expect(response.headers.get("Access-Control-Allow-Credentials")).toBe("true");
  expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  expect(response.headers.get("Vary")).toContain("Origin");
});

it.each([
  "https://evil.example",
  "https://studio.jayantgoyal.com.evil.example",
  "https://studio.jayantgoyal.com:444",
  "null",
  "https://jayantgoyal.com@evil.example",
])("rejects untrusted origin %s before identity lookup", async (origin) => {
  const response = await GET(request(origin));
  expect(response.status).toBe(403);
  expect(response.headers.has("Access-Control-Allow-Origin")).toBe(false);
  expect(mocks.client).not.toHaveBeenCalled();
  expect(OPTIONS(request(origin)).status).toBe(403);
});

it("permits explicitly configured Preview origins only", async () => {
  vi.stubEnv(
    "NEXT_PUBLIC_AUTH_RETURN_ORIGINS",
    "https://studio-preview.vercel.app",
  );
  expect((await GET(request("https://studio-preview.vercel.app"))).status).toBe(
    200,
  );
  expect((await GET(request("https://other-preview.vercel.app"))).status).toBe(
    403,
  );
});

it("handles signed-out discovery without trusting user headers", async () => {
  mocks.user.mockResolvedValue({
    data: { user: null },
    error: { name: "AuthSessionMissingError" },
  });
  const response = await GET(request());
  expect(await response.json()).toEqual({
    isAuthenticated: false,
    hasAdminAccess: false,
  });
  expect(mocks.capability).not.toHaveBeenCalled();
});

it.each([false, true])(
  "returns live Admin entry capability %s",
  async (allowed) => {
    mocks.capability.mockResolvedValue({ allowed, error: null });
    expect(await (await GET(request())).json()).toEqual({
      isAuthenticated: true,
      hasAdminAccess: allowed,
    });
    expect(mocks.capability).toHaveBeenCalledWith(
      expect.anything(),
      "admin.console.enter",
    );
  },
);

it("fails closed on IAM or Auth errors", async () => {
  mocks.capability.mockResolvedValue({ allowed: false, error: "Unavailable" });
  expect((await GET(request())).status).toBe(503);
  mocks.user.mockResolvedValue({
    data: { user: null },
    error: { name: "AuthRetryableFetchError" },
  });
  expect((await GET(request())).status).toBe(503);
});

it("preserves refreshed cookies on the credentialed response", async () => {
  mocks.client.mockImplementation(async ({ responseCookies }) => {
    responseCookies.set("refreshed-session", "test-session", {
      httpOnly: true,
      secure: true,
    });
    return { auth: { getUser: mocks.user } };
  });
  const response = await GET(request());
  expect(response.cookies.get("refreshed-session")?.value).toBe("test-session");
  expect(response.headers.get("Access-Control-Allow-Origin")).toBe(
    "https://studio.jayantgoyal.com",
  );
});

it("fails closed without configuration or when a provider throws", async () => {
  mocks.user.mockRejectedValue(new Error("Provider unavailable"));
  expect((await GET(request())).status).toBe(503);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
  expect((await GET(request())).status).toBe(503);
});

it("supports credentialed preflight without authenticating", () => {
  expect(OPTIONS(request()).status).toBe(204);
  expect(mocks.client).not.toHaveBeenCalled();
});
