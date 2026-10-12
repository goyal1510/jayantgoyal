import { describe, expect, it } from "vitest";

import { MAX_JWT_LENGTH, parseJWT } from "./jwt-parser";

function encode(value: unknown) {
  return Buffer.from(JSON.stringify(value), "utf8").toString("base64url");
}

function token(payload: unknown = {}, header: unknown = { alg: "HS256" }) {
  return `${encode(header)}.${encode(payload)}.c2ln`;
}

describe("local JWT inspection", () => {
  it("decodes the published RFC 7519 example", () => {
    const example =
      "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9." +
      "eyJpc3MiOiJqb2UiLA0KICJleHAiOjEzMDA4MTkzODAsDQogImh0dHA6Ly9leGFt" +
      "cGxlLmNvbS9pc19yb290Ijp0cnVlfQ." +
      "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk";
    expect(parseJWT(example)).toEqual({
      header: { alg: "HS256", typ: "JWT" },
      payload: {
        iss: "joe",
        exp: 1300819380,
        "http://example.com/is_root": true,
      },
      signature: "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk",
    });
  });

  it("preserves Unicode in both header and claims", () => {
    const header = { alg: "HS256", kid: "clé 🔑" };
    const payload = {
      name: "जयंत",
      city: "東京",
      emoji: "🚀",
      nested: { café: true },
    };
    expect(parseJWT(token(payload, header))).toMatchObject({ header, payload });
  });

  it("accepts surrounding whitespace without changing claim whitespace", () => {
    expect(parseJWT(`\n ${token({ text: "  hello\n" })} \t`).payload).toEqual({
      text: "  hello\n",
    });
  });

  it("allows empty claim objects and unsecured tokens for inspection", () => {
    expect(parseJWT(`${encode({ alg: "none" })}.${encode({})}.`)).toEqual({
      header: { alg: "none" },
      payload: {},
      signature: "",
    });
  });

  it("does not claim to verify signatures or validate expiration", () => {
    expect(parseJWT(token({ exp: 0 })).payload.exp).toBe(0);
    expect(
      parseJWT(token({}, { alg: "unknown-for-inspection" })).header.alg,
    ).toBe("unknown-for-inspection");
  });

  it.each(["", "abc", "a.b", ".e30.c2ln", "e30..c2ln", "a.b.c.d"])(
    "rejects malformed compact structure: %s",
    (input) => {
      expect(() => parseJWT(input)).toThrow("three dot-separated parts");
    },
  );

  it("explains that encrypted tokens are unsupported", () => {
    expect(() => parseJWT("a.b.c.d.e")).toThrow("Encrypted JWTs");
  });

  it.each(["a", "a+", "a/", "e30=", "e3 0", "e3\n0", "e31"])(
    "rejects invalid or noncanonical header encoding: %s",
    (segment) => {
      expect(() => parseJWT(`${segment}.${encode({})}.c2ln`)).toThrow(
        "Header must use",
      );
    },
  );

  it("rejects invalid payload and signature encodings", () => {
    expect(() => parseJWT(`${encode({ alg: "HS256" })}.a.c2ln`)).toThrow(
      "Payload must use",
    );
    expect(() =>
      parseJWT(`${encode({ alg: "HS256" })}.${encode({})}.sig!`),
    ).toThrow("Signature must use");
  });

  it("rejects malformed UTF-8 instead of displaying replacement characters", () => {
    const invalidUtf8 = Buffer.from([
      0x7b, 0x22, 0x78, 0x22, 0x3a, 0x22, 0xc3, 0x28, 0x22, 0x7d,
    ]).toString("base64url");
    expect(() =>
      parseJWT(`${encode({ alg: "HS256" })}.${invalidUtf8}.c2ln`),
    ).toThrow("Payload must contain valid UTF-8");
    expect(() => parseJWT(`${invalidUtf8}.${encode({})}.c2ln`)).toThrow(
      "Header must contain valid UTF-8",
    );
  });

  it("reports invalid JSON without echoing secrets", () => {
    const secret = "private-token-content";
    const badJson = Buffer.from(secret).toString("base64url");
    expect(() =>
      parseJWT(`${encode({ alg: "HS256" })}.${badJson}.c2ln`),
    ).toThrow("Payload must contain valid JSON.");
  });

  it.each([null, [], "text", 42, true])(
    "rejects non-object JSON: %j",
    (value) => {
      expect(() => parseJWT(token(value))).toThrow(
        "Payload must be a JSON object",
      );
      expect(() => parseJWT(token({}, value))).toThrow(
        "Header must be a JSON object",
      );
    },
  );

  it.each([{}, { alg: null }, { alg: 42 }, { alg: " " }])(
    "requires an algorithm string: %j",
    (header) => {
      expect(() => parseJWT(token({}, header))).toThrow(
        "Header must include an alg string",
      );
    },
  );

  it("rejects unencoded payload mode", () => {
    expect(() => parseJWT(token({}, { alg: "HS256", b64: false }))).toThrow(
      "Unencoded payloads",
    );
  });

  it("distinguishes missing signatures from unsecured tokens", () => {
    expect(() =>
      parseJWT(`${encode({ alg: "HS256" })}.${encode({})}.`),
    ).toThrow("must include one");
    expect(() => parseJWT(token({}, { alg: "none" }))).toThrow(
      "empty signature",
    );
  });

  it("bounds input before decoding, including surrounding whitespace", () => {
    const prefix = `${encode({ alg: "HS256" })}.`;
    const suffix = ".c2ln";
    const jsonLength = Math.floor(
      ((MAX_JWT_LENGTH - prefix.length - suffix.length) * 3) / 4,
    );
    const atLimit = `${prefix}${encode({ text: "a".repeat(jsonLength - 11) })}${suffix}`;
    expect(atLimit.length).toBe(MAX_JWT_LENGTH);
    expect(parseJWT(atLimit).payload.text).toHaveLength(jsonLength - 11);
    expect(() => parseJWT(atLimit + " ")).toThrow("Token is too large");
    expect(() => parseJWT("a".repeat(MAX_JWT_LENGTH + 1))).toThrow(
      "Token is too large",
    );
  });
});
