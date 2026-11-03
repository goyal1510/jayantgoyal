import { afterEach, describe, expect, it, vi } from "vitest";
import { observeTransaction } from "./transaction-observation";

afterEach(() => vi.restoreAllMocks());

describe("transaction diagnostics", () => {
  it("does not log normal successful traffic or its result", async () => {
    const log = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(performance, "now")
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(499);
    expect(
      await observeTransaction("auth", "user", async () => "private result"),
    ).toBe("private result");
    expect(log).not.toHaveBeenCalled();
  });

  it("reports slow transactions without their result or SQL", async () => {
    const log = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(performance, "now")
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(600);
    await observeTransaction("studio", "backend", async () => "private result");
    expect(JSON.parse(log.mock.calls[0]![0])).toEqual({
      event: "database.transaction",
      product: "studio",
      mode: "backend",
      outcome: "ok",
      duration_ms: 600,
    });
  });

  it.each(["23505", "secret-token"])(
    "redacts failures and preserves the original rejection: %s",
    async (code) => {
      const log = vi.spyOn(console, "warn").mockImplementation(() => {});
      const error = Object.assign(new Error("secret SQL and token"), { code });
      await expect(
        observeTransaction("admin", "user", async () => {
          throw error;
        }),
      ).rejects.toBe(error);
      const event = JSON.parse(log.mock.calls[0]![0]);
      expect(event.outcome).toBe("error");
      expect(event.sqlstate).toBe(code === "23505" ? code : undefined);
      expect(log.mock.calls[0]![0]).not.toContain("secret");
    },
  );

  it("does not change a committed result when logging fails", async () => {
    vi.spyOn(performance, "now")
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(600);
    vi.spyOn(console, "warn").mockImplementation(() => {
      throw new Error("logger unavailable");
    });
    expect(
      await observeTransaction("portfolio", "public", async () => 42),
    ).toBe(42);
  });
});
