import { table53bDensity } from "./fuel-density-table53b";

type FuelDensityResult =
  | { densityAt15: number; error?: never }
  | { densityAt15?: never; error: string };

/**
 * Converts a raw 15°C-calibrated glass-hydrometer reading to reference density.
 * Scope is deliberately limited to 0–55°C and the Table B reference-density
 * domain, 653–1075 kg/m³. No instrument calibration or meniscus offset is added.
 * Uses Table 53B input/intermediate rounding and returns one decimal place.
 */
export function calculateFuelDensity(
  observedDensity: number,
  temperature: number,
): FuelDensityResult {
  if (!Number.isFinite(temperature) || temperature < 0 || temperature > 55) {
    return { error: "Enter a sample temperature from 0 to 55°C." };
  }
  if (
    !Number.isFinite(observedDensity) ||
    observedDensity < 600 ||
    observedDensity > 1100
  ) {
    return {
      error:
        "Enter a hydrometer reading from 600 to 1100 kg/m³ (for example, 745, not 0.745).",
    };
  }

  const densityAt15 = table53bDensity(observedDensity, temperature);
  if (densityAt15 === undefined || densityAt15 < 653 || densityAt15 > 1075) {
    return {
      error:
        "These readings are outside the supported Table 53B density range (653–1075 kg/m³) or could not be converted reliably. Check them against your printed table.",
    };
  }
  return { densityAt15 };
}
