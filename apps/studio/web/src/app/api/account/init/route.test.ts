import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  assurance: vi.fn(),
  queryData: vi.fn(),
  access: vi.fn(),
  terms: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn().mockResolvedValue({
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: {
          user: {
            id: "test-user",
            email: "test@example.test",
            factors: [{ status: "verified", factor_type: "totp" }],
          },
        },
        error: null,
      }),
      mfa: { getAuthenticatorAssuranceLevel: mocks.assurance },
    },
  }),
}));
vi.mock("@jayantgoyal/web-auth/data", () => ({ queryData: mocks.queryData }));
vi.mock("@jayantgoyal/web-auth/authorization", () => ({
  checkProductAccess: mocks.access,
}));
vi.mock("@/lib/terms", () => ({ hasAcceptedStudioTerms: mocks.terms }));

import { GET } from "./route";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.queryData.mockResolvedValue({ data: null });
  mocks.access.mockResolvedValue({ allowed: true });
  mocks.terms.mockResolvedValue(true);
});

describe("Studio account bootstrap", () => {
  it("reads no account data while the verified factor is pending", async () => {
    mocks.assurance.mockResolvedValue({
      data: { currentLevel: "aal1", nextLevel: "aal2" },
      error: null,
    });

    const response = await GET(
      new NextRequest("https://studio.example.test/api/account/init"),
    );

    await expect(response.json()).resolves.toEqual({
      user: null,
      isAuthenticated: false,
      needsAcceptance: false,
    });
    expect(mocks.queryData).not.toHaveBeenCalled();
    expect(mocks.access).not.toHaveBeenCalled();
    expect(mocks.terms).not.toHaveBeenCalled();
  });

  it("loads account state once MFA is complete", async () => {
    mocks.assurance.mockResolvedValue({
      data: { currentLevel: "aal2", nextLevel: "aal2" },
      error: null,
    });

    const response = await GET(
      new NextRequest("https://studio.example.test/api/account/init"),
    );

    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(mocks.queryData).toHaveBeenCalledOnce();
    expect(await response.json()).toMatchObject({ isAuthenticated: true });
  });
});
