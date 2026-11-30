/**
 * Full-precision implementation of the 1980 Table 53B correlations, including
 * expansion of a glass hydrometer calibrated at 15°C. This is equation-based;
 * it does not reproduce the standard's intermediate rounding/truncation rules.
 *
 * Metric coefficients: ABB CM/eXL/FR-EN, October 2017, pp. 6–8.
 * https://library.e.abb.com/public/1cd9d80704364862a1ddcfb915280467/CM_eXL_FR-EN_B_102017.pdf
 * Glass correction: Institute for Interlaboratory Studies, Density Guidance,
 * July 2002, p. 11. https://www.iisnl.com/pdf/DensityGuidance.pdf
 * CTL equation: MOL Group Workshop 2011/2, Fuel Stock Management, p. 100.
 * https://mol.hu/images/pdf/A_MOL_rol/Mediaszoba/MOL_Group_Szakmai_Tudomanyos_Kozlemenyek/SZTK_2011_2_vegso_kicsi.pdf
 */

type FuelDensityResult =
  | { densityAt15: number; error?: never }
  | { densityAt15?: never; error: string };

// Table B chooses its correlation by density at the reference temperature,
// rather than by the product's commercial name (diesel can span two groups).
function expansionCoefficient(density: number): number {
  if (density < 770.5) return 346.4228 / density ** 2 + 0.4388 / density;
  if (density < 788) return 2680.3206 / density ** 2 - 0.00336312;
  if (density < 839) return 594.5418 / density ** 2;
  return 186.9696 / density ** 2 + 0.4862 / density;
}

/**
 * Converts a raw 15°C-calibrated glass-hydrometer reading to reference density.
 * Scope is deliberately limited to 0–55°C and the Table B reference-density
 * domain, 653–1075 kg/m³. No instrument calibration or meniscus offset is added.
 * Keeps full precision during iteration and leaves display rounding to callers.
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

  const delta = temperature - 15;
  const glassCorrection = 1 - 0.000023 * delta - 0.00000002 * delta ** 2;
  const density = observedDensity * glassCorrection;
  let reference = observedDensity;

  // Fixed-point inversion of rho(T) = rho(15) × CTL. Bound work and fail
  // explicitly rather than presenting an unconverged numerical result.
  for (let iteration = 0; iteration < 100; iteration++) {
    const alphaDelta = expansionCoefficient(reference) * delta;
    const ctl = Math.exp(-alphaDelta * (1 + 0.8 * alphaDelta));
    const next = density / ctl;
    if (Math.abs(next - reference) < 0.000001) {
      if (next < 653 || next > 1075) {
        return {
          error:
            "The corrected density is outside the supported Table 53B range (653–1075 kg/m³). Check both readings.",
        };
      }
      return { densityAt15: next };
    }
    reference = next;
  }
  return {
    error:
      "These readings could not be converted reliably. Check them against your printed table.",
  };
}
