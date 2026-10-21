import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("next/cache", () => ({ unstable_cache: (read: unknown) => read }));
import { getCloudflareTraffic } from "./cloudflare-server";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});
function respond(zone: unknown, errors?: unknown[]) {
  vi.stubEnv("CLOUDFLARE_API_TOKEN", "test-token");
  vi.stubEnv("CLOUDFLARE_ZONE_ID", "test-zone");
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValue(
        new Response(
          JSON.stringify({ data: { viewer: { zones: [zone] } }, errors }),
        ),
      ),
  );
  vi.spyOn(console, "error").mockImplementation(() => {});
}

describe("Cloudflare traffic availability", () => {
  it("distinguishes an explicitly empty period from a provider failure", async () => {
    respond({ series: [], totals: [] });
    const result = await getCloudflareTraffic("24h");
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error("Expected a valid empty snapshot");
    expect(result.snapshot.points).toEqual([]);
    expect(result.snapshot.countries).toEqual([]);
    expect(result.snapshot.totals.requests).toBe(0);
    expect(result.snapshot.totals.visitors).toBe(0);
  });
  it("does not treat omitted totals as a valid empty period", async () => {
    respond({ series: [] });
    expect(await getCloudflareTraffic("24h")).toEqual({
      ok: false,
      reason: "provider",
    });
  });
  it("does not hide GraphQL errors behind a zero snapshot", async () => {
    respond({ series: [], totals: [] }, [{ message: "Denied" }]);
    expect(await getCloudflareTraffic("24h")).toEqual({
      ok: false,
      reason: "provider",
    });
  });
  it("retains non-empty aggregate measurements", async () => {
    const group = {
      dimensions: { date: "2026-10-20" },
      sum: { requests: 15, bytes: 200, cachedBytes: 100 },
      uniq: { uniques: 3 },
    };
    respond({ series: [group], totals: [group] });
    const result = await getCloudflareTraffic("7d");
    expect(result.ok && result.snapshot.totals.requests).toBe(15);
  });
});
