import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { reuseRequestAuth } from "./request-auth";
import { verifyDatabaseIdentity } from "./database";

function request() {
  let token = "token-a";
  let invalidate = () => {};
  const getUser = vi
    .fn()
    .mockResolvedValue({ data: { user: { id: "owner" } }, error: null });
  const getClaims = vi.fn().mockResolvedValue({
    data: {
      claims: {
        sub: "owner",
        role: "authenticated",
        exp: Math.floor(Date.now() / 1000) + 60,
      },
    },
    error: null,
  });
  const auth = {
    getUser,
    getClaims,
    signInWithPassword: vi.fn(),
    exchangeCodeForSession: vi.fn(),
    verifyOtp: vi.fn(),
    getSession: vi.fn(async () => ({
      data: { session: { access_token: token } },
      error: null,
    })),
    onAuthStateChange: vi.fn((callback: () => void) => {
      invalidate = callback;
    }),
  };
  const originalAuth = { ...auth };
  const client = reuseRequestAuth({ auth } as unknown as SupabaseClient);
  return {
    client,
    getUser,
    getClaims,
    auth: originalAuth,
    invalidate: () => invalidate(),
    rotate: () => {
      token = "token-b";
    },
  };
}

describe("request-scoped Auth verification", () => {
  const exchanges = [
    "signInWithPassword",
    "exchangeCodeForSession",
    "verifyOtp",
  ] as const;
  it.each(exchanges)(
    "reuses the verified user from %s, including MFA factors",
    async (method) => {
      const r = request();
      const user = {
        id: "owner",
        factors: [{ id: "totp", factor_type: "totp", status: "verified" }],
      };
      const response = {
        data: {
          user,
          session: {
            user,
            access_token: "token-a",
            expires_at: Date.now() / 1000 + 60,
          },
        },
        error: null,
      };
      r.auth[method].mockImplementation(async () => {
        r.invalidate(); // The SDK emits SIGNED_IN before returning the exchange.
        return response;
      });
      // Exercise each wrapper without coupling these cache tests to form inputs.
      const exchange = r.client.auth[method] as (
        input: never,
      ) => Promise<unknown>;
      expect(await exchange({} as never)).toBe(response);
      expect((await r.client.auth.getUser()).data.user).toEqual(user);
      await verifyDatabaseIdentity(r.client);
      expect(r.getUser).not.toHaveBeenCalled();
      expect(r.getClaims).toHaveBeenCalledTimes(1);
      r.invalidate();
      await r.client.auth.getUser();
      expect(r.getUser).toHaveBeenCalledTimes(1);
    },
  );
  it.each(["error", "expired", "mismatch", "missing-session"])(
    "does not trust an exchange with %s",
    async (kind) => {
      const r = request();
      r.auth.signInWithPassword.mockResolvedValue({
        data: {
          user: { id: "owner" },
          session:
            kind === "missing-session"
              ? null
              : {
                  user: { id: kind === "mismatch" ? "another" : "owner" },
                  access_token: "token-a",
                  expires_at: kind === "expired" ? 1 : Date.now() / 1000 + 60,
                },
        },
        error: kind === "error" ? new Error("rejected") : null,
      });
      await r.client.auth.signInWithPassword({
        email: "test@example.com",
        password: "test-only",
      });
      await r.client.auth.getUser();
      expect(r.getUser).toHaveBeenCalledTimes(1);
    },
  );
  it("never seeds a verified user from a cookie session or auth-state notification", async () => {
    const r = request();
    r.invalidate();
    await r.client.auth.getUser();
    expect(r.getUser).toHaveBeenCalledWith("token-a");
  });
  it("shares layout, parallel and sequential database checks for the exact request token", async () => {
    const r = request();
    await r.client.auth.getUser();
    await Promise.all(
      Array.from({ length: 9 }, () => verifyDatabaseIdentity(r.client)),
    );
    await verifyDatabaseIdentity(r.client);
    expect(r.getUser).toHaveBeenCalledTimes(1);
    expect(r.getUser).toHaveBeenCalledWith("token-a");
    expect(r.getClaims).toHaveBeenCalledTimes(1);
    expect(r.getClaims).toHaveBeenCalledWith("token-a");
  });
  it("does not reuse verification between request clients", async () => {
    const a = request(),
      b = request();
    await verifyDatabaseIdentity(a.client);
    b.getUser.mockResolvedValueOnce({
      data: { user: null },
      error: new Error("revoked"),
    });
    await expect(verifyDatabaseIdentity(b.client)).rejects.toThrow(
      "Unauthorized",
    );
    expect(b.getUser).toHaveBeenCalledTimes(1);
  });
  it("reverifies rotated tokens and invalidates on auth state changes", async () => {
    const r = request();
    await verifyDatabaseIdentity(r.client);
    r.rotate();
    await verifyDatabaseIdentity(r.client);
    expect(r.getUser).toHaveBeenLastCalledWith("token-b");
    r.invalidate();
    await verifyDatabaseIdentity(r.client);
    expect(r.getUser).toHaveBeenCalledTimes(3);
    expect(r.getClaims).toHaveBeenCalledTimes(3);
  });
  it("retains fail-closed errors and checks expiration even on a reused result", async () => {
    const r = request();
    r.getClaims.mockResolvedValue({
      data: { claims: { sub: "owner", role: "authenticated", exp: 1 } },
      error: null,
    });
    await expect(verifyDatabaseIdentity(r.client)).rejects.toThrow(
      "Unauthorized",
    );
    await expect(verifyDatabaseIdentity(r.client)).rejects.toThrow(
      "Unauthorized",
    );
  });
  it("does not reuse a default verification for explicit verification options", async () => {
    const r = request();
    await r.client.auth.getClaims("token-a");
    await r.client.auth.getClaims("token-a", { allowExpired: false });
    expect(r.getClaims).toHaveBeenCalledTimes(2);
  });
});
