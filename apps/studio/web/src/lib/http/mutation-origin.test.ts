import { expect, it } from "vitest";
import { NextRequest } from "next/server";
import { isSameOriginMutation } from "./mutation-origin";
it("accepts matching local origins and rejects cross-origin form requests", () => {
  expect(
    isSameOriginMutation(
      new NextRequest("http://localhost:3001/api/finance", {
        headers: { origin: "http://localhost:3001" },
      }),
    ),
  ).toBe(true);
  for (const origin of [
    "https://evil.example",
    "null",
    "http://localhost:3001/path",
  ])
    expect(
      isSameOriginMutation(
        new NextRequest("http://localhost:3001/api/finance", {
          headers: { origin },
        }),
      ),
    ).toBe(false);
});
it("recognizes the private Codespaces forwarding origin", () => {
  expect(
    isSameOriginMutation(
      new NextRequest("http://localhost:3001/api/finance", {
        headers: {
          origin: "https://codespace-3001.app.github.dev",
          "x-forwarded-host": "codespace-3001.app.github.dev",
          "x-forwarded-proto": "https",
        },
      }),
    ),
  ).toBe(true);
});
