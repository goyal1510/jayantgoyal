import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { verifyDatabaseIdentity } from "./database";

function client(
  options: {
    sub?: string;
    role?: string;
    exp?: number;
    userError?: boolean;
    claimsError?: boolean;
    sessionError?: boolean;
  } = {},
) {
  const auth = {
    getSession: vi.fn().mockResolvedValue({
      data: { session: { access_token: "exact-request-token" } },
      error: options.sessionError ? new Error("expired") : null,
    }),
    getUser: vi.fn().mockResolvedValue({
      data: { user: { id: "owner" } },
      error: options.userError ? new Error("revoked") : null,
    }),
    getClaims: vi.fn().mockResolvedValue({
      data: {
        claims: {
          sub: options.sub ?? "owner",
          role: options.role ?? "authenticated",
          exp: options.exp ?? Math.floor(Date.now() / 1000) + 60,
          aal: "aal2",
          session_id: "verified-session",
        },
      },
      error: options.claimsError ? new Error("invalid signature") : null,
    }),
  };
  return { auth, client: { auth } as unknown as SupabaseClient };
}
describe("verified database identity", () => {
  it("verifies the exact token live and cryptographically, retaining signed assurance/session claims", async () => {
    const c = client();
    expect(await verifyDatabaseIdentity(c.client)).toMatchObject({
      sub: "owner",
      role: "authenticated",
      aal: "aal2",
      session_id: "verified-session",
    });
    expect(c.auth.getUser).toHaveBeenCalledWith("exact-request-token");
    expect(c.auth.getClaims).toHaveBeenCalledWith("exact-request-token");
  });
  it.each([
    { sub: "another-user" },
    { role: "service_role" },
    { exp: 1 },
    { exp: NaN },
    { userError: true },
    { claimsError: true },
    { sessionError: true },
  ])(
    "rejects invalid identities before database access: %j",
    async (options) => {
      await expect(
        verifyDatabaseIdentity(client(options).client),
      ).rejects.toThrow("Unauthorized");
    },
  );
});
