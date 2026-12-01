import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  assurance: vi.fn(),
}));

vi.mock("@jayantgoyal/web-auth/server", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@jayantgoyal/web-auth/server")>();
  return {
    ...actual,
    createSupabaseRequestClient: vi.fn().mockImplementation(async (options) => {
      options.responseCookies.set("__Secure-jg-session-v1", "refreshed", {
        domain: "jayantgoyal.com",
        secure: true,
        path: "/",
      });
      options.responseHeaders.set("cache-control", "private, no-store");
      return {
        auth: {
          getUser: mocks.getUser,
          mfa: { getAuthenticatorAssuranceLevel: mocks.assurance },
        },
      };
    }),
  };
});

import proxy from "./proxy";

function accountRequest(pathname = "/account/security", cookie = true) {
  return new NextRequest(`https://auth.jayantgoyal.com${pathname}`, {
    headers: cookie ? { cookie: "__Secure-jg-session-v1=session" } : {},
  });
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "anon-key");
  vi.stubEnv("NEXT_PUBLIC_AUTH_SESSION_MODE", "platform");
  mocks.getUser.mockResolvedValue({
    data: {
      user: { id: "verified-user", last_sign_in_at: "2020-01-01T00:00:00Z" },
    },
    error: null,
  });
  mocks.assurance.mockResolvedValue({
    data: { currentLevel: "aal1", nextLevel: "aal1" },
    error: null,
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("Auth shared-session account access", () => {
  it.each([
    "/account/security",
    "/account/profile",
    "/account/password",
    "/account/providers",
    "/account/mfa",
  ])("accepts an older verified session on %s", async (pathname) => {
    const response = await proxy(accountRequest(pathname));
    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("x-middleware-next")).toBe("1");
    expect(response.cookies.get("__Secure-jg-session-v1")?.value).toBe(
      "refreshed",
    );
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(mocks.getUser).toHaveBeenCalledOnce();
  });

  it("redirects missing sessions to entry with the account return target", async () => {
    const response = await proxy(accountRequest("/account/profile", false));
    const target = new URL(response.headers.get("location")!);
    expect(target.pathname).toBe("/welcome");
    expect(target.searchParams.get("return_to")).toBe("/account/profile");
    expect(mocks.getUser).not.toHaveBeenCalled();
  });

  it("does not trust cookie presence when live identity verification fails", async () => {
    mocks.getUser.mockResolvedValue({
      data: { user: null },
      error: { message: "Invalid session" },
    });
    const response = await proxy(accountRequest());
    expect(new URL(response.headers.get("location")!).pathname).toBe("/welcome");
  });

  it("preserves MFA step-up and refreshed auth state", async () => {
    mocks.assurance.mockResolvedValue({
      data: { currentLevel: "aal1", nextLevel: "aal2" },
      error: null,
    });
    const response = await proxy(accountRequest("/account/profile?tab=avatar"));
    const target = new URL(response.headers.get("location")!);
    expect(target.pathname).toBe("/mfa");
    expect(target.searchParams.get("return_to")).toBe(
      "/account/profile?tab=avatar",
    );
    expect(response.cookies.get("__Secure-jg-session-v1")?.value).toBe(
      "refreshed",
    );
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });

  it("accepts an older session that already completed MFA", async () => {
    mocks.assurance.mockResolvedValue({
      data: { currentLevel: "aal2", nextLevel: "aal2" },
      error: null,
    });
    const response = await proxy(accountRequest());
    expect(response.headers.get("location")).toBeNull();
  });
});
