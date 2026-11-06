import { afterAll, describe, expect, it, vi } from "vitest";

import {
  CANONICAL_AUTH_ORIGIN,
  buildAuthAccountSecurityUrl,
  buildAuthForgotPasswordUrl,
  buildAuthLoginUrl,
  buildAuthLogoutUrl,
  buildAuthMfaUrl,
  resolveAuthApplicationOrigin,
  resolveExternalRequestUrl,
} from "./entry";

function headers(values: Record<string, string | null>) {
  return { get: (name: string) => values[name] ?? null };
}

afterAll(() => {
  vi.unstubAllEnvs();
});

describe("canonical Auth entry ownership", () => {
  it("accepts only the canonical or approved local Auth origins", () => {
    expect(resolveAuthApplicationOrigin()).toBe(CANONICAL_AUTH_ORIGIN);
    expect(resolveAuthApplicationOrigin("http://localhost:3003")).toBe(
      "http://localhost:3003",
    );
    expect(resolveAuthApplicationOrigin("https://evil.example")).toBe(
      CANONICAL_AUTH_ORIGIN,
    );
    expect(
      resolveAuthApplicationOrigin("https://auth.jayantgoyal.com.evil.example"),
    ).toBe(CANONICAL_AUTH_ORIGIN);
  });

  it("accepts only the exact Auth host under the configured local test domain", () => {
    expect(
      resolveAuthApplicationOrigin(
        "https://auth.jayantgoyal.test",
        "jayantgoyal.test",
      ),
    ).toBe("https://auth.jayantgoyal.test");
    expect(
      resolveAuthApplicationOrigin(
        "https://auth.jayantgoyal.test.evil.example",
        "jayantgoyal.test",
      ),
    ).toBe(CANONICAL_AUTH_ORIGIN);
    expect(
      resolveAuthApplicationOrigin(
        "https://auth.jayantgoyal.com",
        "jayantgoyal.com",
      ),
    ).toBe(CANONICAL_AUTH_ORIGIN);
  });

  it("accepts the exact Auth port under a configured localhost parent", () => {
    expect(
      resolveAuthApplicationOrigin(
        "http://auth.jayantgoyal.localhost:3003",
        "jayantgoyal.localhost",
      ),
    ).toBe("http://auth.jayantgoyal.localhost:3003");
    expect(
      resolveAuthApplicationOrigin(
        "http://auth.jayantgoyal.localhost:4000",
        "jayantgoyal.localhost",
      ),
    ).toBe(CANONICAL_AUTH_ORIGIN);
  });

  it("builds an exact cross-application return destination", () => {
    const login = buildAuthLoginUrl({
      requestUrl: "https://studio.jayantgoyal.com/welcome",
      returnPath: "/files?folder=one",
    });

    expect(login.origin).toBe(CANONICAL_AUTH_ORIGIN);
    expect(login.pathname).toBe("/welcome");
    expect(login.searchParams.get("return_to")).toBe(
      "https://studio.jayantgoyal.com/files?folder=one",
    );
  });

  it("uses the local Auth app when a local product has no explicit Auth URL", () => {
    vi.stubEnv("NEXT_PUBLIC_AUTH_URL", "");
    const login = buildAuthLoginUrl({
      requestUrl: "http://localhost:3002/welcome",
      returnPath: "/portfolio",
    });

    expect(login.origin).toBe("http://localhost:3003");
    expect(login.searchParams.get("return_to")).toBe(
      "http://localhost:3002/portfolio",
    );
  });

  it("preserves the browser-facing host when Next development normalizes the request URL", () => {
    const requestUrl = resolveExternalRequestUrl({
      requestUrl: "http://localhost:3001/welcome?redirect=%2Ffiles",
      requestHeaders: headers({
        host: "studio.jayantgoyal.localhost:3001",
        "x-forwarded-proto": "http",
      }),
    });

    expect(requestUrl.toString()).toBe(
      "http://studio.jayantgoyal.localhost:3001/welcome?redirect=%2Ffiles",
    );
  });

  it("uses the browser-facing host in a local Auth return destination", () => {
    const login = buildAuthLoginUrl({
      requestUrl: "http://localhost:3002/welcome?redirect=%2Fusers",
      requestHeaders: headers({
        "x-forwarded-host": "admin.jayantgoyal.localhost:3002",
        "x-forwarded-proto": "http",
      }),
      returnPath: "/users",
      authOrigin: "http://auth.jayantgoyal.localhost:3003",
    });

    expect(login.searchParams.get("return_to")).toBe(
      "http://admin.jayantgoyal.localhost:3002/users",
    );
  });

  it("rejects external and protocol-relative return destinations", () => {
    const login = buildAuthLoginUrl({
      requestUrl: "https://admin.jayantgoyal.com/welcome",
      returnPath: "//evil.example/phish",
    });

    expect(login.searchParams.get("return_to")).toBe(
      "https://admin.jayantgoyal.com/",
    );
  });

  it.each([
    [
      "https://admin.jayantgoyal.com/users?role=admin#active",
      "https://auth.jayantgoyal.com/account/security",
    ],
    [
      "https://studio.jayantgoyal.com/files?folder=one#selected",
      "https://auth.jayantgoyal.com/account/security",
    ],
    [
      "http://localhost:3001/files?folder=one",
      "http://localhost:3003/account/security",
    ],
  ])(
    "opens account security without a return target from %s",
    (requestUrl, expected) => {
      vi.stubEnv("NEXT_PUBLIC_AUTH_URL", "");
      expect(buildAuthAccountSecurityUrl({ requestUrl }).toString()).toBe(
        expected,
      );
    },
  );

  it("preserves the exact application context for canonical logout", () => {
    const logout = buildAuthLogoutUrl({
      requestUrl: "http://localhost:3001/files?folder=one",
      authOrigin: "http://localhost:3003",
    });

    expect(logout.toString()).toBe(
      "http://localhost:3003/logout?return_to=http%3A%2F%2Flocalhost%3A3001%2Ffiles%3Ffolder%3Done",
    );
  });

  it("routes recovery requests to the canonical Auth owner", () => {
    expect(
      buildAuthForgotPasswordUrl({
        requestUrl: "https://studio.jayantgoyal.com/forgot-password",
      }).toString(),
    ).toBe("https://auth.jayantgoyal.com/forgot-password");
  });

  it("routes MFA step-up through Auth with an exact product return target", () => {
    expect(
      buildAuthMfaUrl({
        requestUrl: "https://admin.jayantgoyal.com/mfa-verify",
        returnPath: "/users?role=admin",
      }).toString(),
    ).toBe(
      "https://auth.jayantgoyal.com/mfa?return_to=https%3A%2F%2Fadmin.jayantgoyal.com%2Fusers%3Frole%3Dadmin",
    );
  });

  it("rejects an external MFA return target", () => {
    expect(
      buildAuthMfaUrl({
        requestUrl: "https://admin.jayantgoyal.com/mfa-verify",
        returnPath: "https://evil.example/phish",
      }).searchParams.get("return_to"),
    ).toBe("https://admin.jayantgoyal.com/");
  });
});
