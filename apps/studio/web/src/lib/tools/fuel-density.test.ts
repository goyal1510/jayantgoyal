import { describe, expect, it } from "vitest";
import { calculateFuelDensity } from "./fuel-density";
import { buildToolPageMetadata } from "./metadata";
import sitemap from "@/app/sitemap";
import { getToolByPath } from "./tools";

describe("Table 53B equation-based density conversion", () => {
  // Independent forward fixtures evaluated with Python Decimal (40 digits)
  // from the published CTL equation and each metric coefficient set, then
  // divided by HYC to simulate a glass reading. These validate inversion,
  // not conformance to the printed standard's rounding/truncation procedure.
  it.each([
    [736.6767729015685, 30, 750],
    [763.9988180622245, 35, 780],
    [802.230431677448, 40, 820],
    [839.6624393601509, 30, 850],
    [860.2589027345083, 0, 850],
  ])(
    "converts %s at %s°C to %s, including glass expansion",
    (observed, temperature, reference) => {
      expect(
        calculateFuelDensity(observed, temperature).densityAt15,
      ).toBeCloseTo(reference, 5);
    },
  );

  it.each([653, 745.5, 770.5, 788, 830, 839, 1075])(
    "preserves reference density %s at 15°C",
    (density) => {
      expect(calculateFuelDensity(density, 15)).toEqual({
        densityAt15: density,
      });
    },
  );

  it("corrects warmer readings upward and colder readings downward", () => {
    expect(calculateFuelDensity(830, 30).densityAt15).toBeGreaterThan(830);
    expect(calculateFuelDensity(830, 0).densityAt15).toBeLessThan(830);
  });

  it.each([
    [NaN, 30],
    [Infinity, 30],
    [745, NaN],
    [745, Infinity],
    [0.745, 30],
    [599, 30],
    [1101, 30],
    [745, -0.1],
    [745, 55.1],
    [600, 15],
    [1100, 15],
  ])(
    "rejects unsupported readings %s at %s°C without a result",
    (density, temperature) => {
      const result = calculateFuelDensity(density, temperature);
      expect(result.error).toBeTruthy();
      expect(result.densityAt15).toBeUndefined();
    },
  );

  it("registers the public tool with canonical metadata and sitemap coverage", () => {
    const path = "/tools/calculators/fuel-density-calculator";
    const url = `https://studio.jayantgoyal.com${path}`;
    expect(getToolByPath(path)?.id).toBe("fuel-density-calculator");
    expect(buildToolPageMetadata(path).alternates?.canonical).toBe(url);
    expect(sitemap().some((entry) => entry.url === url)).toBe(true);
  });
});
