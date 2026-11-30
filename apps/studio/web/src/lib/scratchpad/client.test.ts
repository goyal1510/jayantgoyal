import { afterEach, describe, expect, it, vi } from "vitest";
import { loadBoard, ScratchpadLoadError } from "./client";

afterEach(() => vi.unstubAllGlobals());

function respond(status: number, body: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn(
      async () =>
        new Response(JSON.stringify(body), {
          status,
          headers: { "Content-Type": "application/json" },
        }),
    ),
  );
}

describe("Scratchpad panel load failures", () => {
  it("retains a membership denial so the panel explains why creation is disabled", async () => {
    respond(403, { error: "Studio access is not assigned." });
    await expect(loadBoard(new URLSearchParams())).rejects.toMatchObject({
      status: 403,
      message: expect.stringContaining("An administrator needs to enable it"),
    });
  });

  it("treats an authorization outage as retryable instead of an access denial", async () => {
    respond(503, {
      error: "Studio access could not be verified. Please try again.",
    });
    await expect(loadBoard(new URLSearchParams())).rejects.toMatchObject({
      status: 503,
    });
  });

  it("explains required terms without pretending there are no boards", async () => {
    respond(403, {
      error: "You must accept the Terms and Conditions to use this feature.",
    });
    await expect(loadBoard(new URLSearchParams())).rejects.toThrow(
      "Review the required terms",
    );
  });

  it("distinguishes an expired session", async () => {
    respond(401, { error: "Unauthorized" });
    await expect(loadBoard(new URLSearchParams())).rejects.toMatchObject({
      status: 401,
    });
  });

  it("does not surface internal database details in the panel", async () => {
    respond(500, { error: "internal query and connection details" });
    await expect(loadBoard(new URLSearchParams())).rejects.toThrow(
      "Boards are temporarily unavailable.",
    );
  });

  it("rejects an HTML or malformed response as a load failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("<html>Sign in</html>")),
    );
    await expect(loadBoard(new URLSearchParams())).rejects.toBeInstanceOf(
      ScratchpadLoadError,
    );
  });

  it("accepts an empty board list as a successful response", async () => {
    respond(200, { boards: [], statuses: [] });
    await expect(
      loadBoard(new URLSearchParams({ settings: "1" })),
    ).resolves.toEqual({ boards: [], statuses: [] });
  });
});
