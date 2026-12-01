import { NextRequest } from "next/server";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  assurance: vi.fn(),
  accepted: vi.fn(),
}));

vi.mock("@jayantgoyal/web-auth/server", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@jayantgoyal/web-auth/server")>();

  return {
    ...actual,
    createSupabaseRequestClient: vi.fn().mockResolvedValue({
      auth: {
        getUser: mocks.getUser,
        mfa: {
          getAuthenticatorAssuranceLevel: mocks.assurance,
        },
      },
      schema: vi.fn(() => ({
        rpc: vi.fn().mockResolvedValue({ data: true, error: null }),
      })),
    }),
  };
});

vi.mock("@jayantgoyal/web-auth/authorization", () => ({
  checkProductAccess: vi.fn().mockResolvedValue({ allowed: true, error: null }),
}));

vi.mock("@/lib/terms", () => ({ hasAcceptedStudioTerms: mocks.accepted }));

import studioProxy from "./proxy";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.assurance.mockResolvedValue({
    data: { currentLevel: "aal2", nextLevel: "aal2" },
    error: null,
  });
  mocks.accepted.mockResolvedValue(true);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "anon-key");
  mocks.getUser.mockResolvedValue({
    data: {
      user: {
        id: "verified-user",
        email: "verified@example.com",
      },
    },
    error: null,
  });
});

afterAll(() => {
  vi.unstubAllEnvs();
});

describe("Studio proxy verified identity forwarding", () => {
  it("keeps public pages accessible without forwarding an MFA-pending identity", async () => {
    mocks.assurance.mockResolvedValue({
      data: { currentLevel: "aal1", nextLevel: "aal2" },
      error: null,
    });
    const response = await studioProxy(
      new NextRequest("https://studio.jayantgoyal.com/", {
        headers: {
          cookie: "__Secure-jg-session-v1=session",
          "x-user-id": "untrusted",
        },
      }),
    );
    expect(response.status).toBe(200);
    expect(mocks.assurance).toHaveBeenCalledOnce();
    expect(response.headers.get("x-middleware-request-x-user-id")).toBeNull();
  });

  it("keeps the cookie-free public path free of Auth calls", async () => {
    const response = await studioProxy(
      new NextRequest("https://studio.jayantgoyal.com/"),
    );
    expect(response.status).toBe(200);
    expect(mocks.getUser).not.toHaveBeenCalled();
  });

  it.each(["/api/account/init", "/api/account/accept-terms", "/api/files"])(
    "blocks %s for an AAL1 session with a verified factor",
    async (pathname) => {
      mocks.assurance.mockResolvedValue({
        data: { currentLevel: "aal1", nextLevel: "aal1" },
        error: null,
      });
      mocks.getUser.mockResolvedValue({
        data: {
          user: {
            id: "verified-user",
            factors: [{ status: "verified", factor_type: "totp" }],
          },
        },
        error: null,
      });
      const response = await studioProxy(
        new NextRequest(`https://studio.jayantgoyal.com${pathname}`),
      );
      expect(response.status).toBe(403);
      await expect(response.json()).resolves.toEqual({
        error: "MFA verification required.",
      });
    },
  );

  it("rejects an account request when session assurance is unavailable", async () => {
    mocks.assurance.mockResolvedValue({
      data: null,
      error: { message: "Unavailable" },
    });
    const response = await studioProxy(
      new NextRequest("https://studio.jayantgoyal.com/api/account/init"),
    );
    expect(response.status).toBe(503);
  });

  it("allows ordinary AAL1 sessions without MFA enrollment", async () => {
    mocks.assurance.mockResolvedValue({
      data: { currentLevel: "aal1", nextLevel: "aal1" },
      error: null,
    });
    const response = await studioProxy(
      new NextRequest("https://studio.jayantgoyal.com/api/account/init"),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("x-middleware-request-x-user-id")).toBe(
      "verified-user",
    );
  });

  it("does not let an obsolete acceptance cookie bypass current database policies", async () => {
    mocks.accepted.mockResolvedValue(false);
    const response = await studioProxy(
      new NextRequest("https://studio.jayantgoyal.com/api/scratchpad", {
        headers: { cookie: "terms_accepted=2026-01-26" },
      }),
    );
    expect(response.status).toBe(403);
    expect(mocks.accepted).toHaveBeenCalled();
  });
  it("replaces forged identity headers with the verified identity", async () => {
    const response = await studioProxy(
      new NextRequest("https://studio.jayantgoyal.com/api/scratchpad", {
        headers: {
          cookie: "terms_accepted=2026-01-26",
          "x-user-id": "forged-user",
          "x-user-email": "forged@example.com",
        },
      }),
    );

    expect(response.headers.get("x-middleware-request-x-user-id")).toBe(
      "verified-user",
    );
    expect(response.headers.get("x-middleware-request-x-user-email")).toBe(
      "verified@example.com",
    );
  });
});
