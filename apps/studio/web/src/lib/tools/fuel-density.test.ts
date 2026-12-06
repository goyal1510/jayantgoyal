import { describe, expect, it } from "vitest";
import { calculateFuelDensity } from "./fuel-density";
import { table53bDensity } from "./fuel-density-table53b";
import { buildToolPageMetadata } from "./metadata";
import sitemap from "@/app/sitemap";
import { getToolByPath } from "./tools";

describe("Table 53B density conversion", () => {
  // Official TAB53B checkout examples, API MPMS 11.1 (1980), Volume X,
  // §11.1.53.6, pp. X-330–344. Test the numerical procedure directly because
  // some examples extend beyond this app's deliberately narrower 0–55°C scope.
  it.each([
    [903.5, 54.45, 930.0],
    [849, -13.6, 829.2],
    [801, 25, 808.2],
    [738, 60, 775.8],
    [779, -10.85, 756.5],
    [684.5, 34.45, 702.5],
    [756, 80, 803.7],
  ])(
    "matches the official checkout: %s at %s°C → %s",
    (density, temp, expected) => {
      expect(table53bDensity(density, temp)).toBe(expected);
    },
  );

  it("returns 827.4 for 825 at 18.5°C before display formatting", () => {
    const result = calculateFuelDensity(825, 18.5);
    expect(result).toEqual({ densityAt15: 827.4 });
    expect(result.densityAt15?.toFixed(1)).toBe("827.4");
  });

  it.each([
    [825.249, 18.5, 825, 18.5],
    [825.25, 18.5, 825.5, 18.5],
    [825, 18.5249, 825, 18.5],
    [825, 18.525, 825, 18.55],
    [825, 18.575, 825, 18.6],
  ])(
    "rounds input %s at %s°C to %s at %s°C",
    (density, temp, roundedDensity, roundedTemp) => {
      expect(calculateFuelDensity(density, temp)).toEqual(
        calculateFuelDensity(roundedDensity, roundedTemp),
      );
    },
  );

  it("rounds density to 0.5 kg/m³ even at the reference temperature", () => {
    expect(calculateFuelDensity(825.24, 15)).toEqual({ densityAt15: 825 });
    expect(calculateFuelDensity(825.25, 15)).toEqual({ densityAt15: 825.5 });
  });

  it.each([653, 745.5, 770.5, 778.5, 779, 787.5, 788, 830, 838.5, 839, 1074.5])(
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
    [652.5, 30],
    [1075, 15],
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
