/**
 * API MPMS 11.1 (1980), Volume X, §11.1.53.5–6 (TAB53B), pp. X-317–344.
 * Source procedure and checkout examples:
 * https://www.scribd.com/document/492006377/Chapter-11-1-Volume-Correction-Factors
 *
 * Integer scales preserve the prescribed truncation and rounding, including
 * signed arithmetic in the seven-term VCF series. BigInt avoids losing digits
 * in intermediate products; integer division truncates toward zero.
 */

type Curve = "gasoline" | "jet" | "fuel" | "transition";

const coefficients = {
  gasoline: [3464228n, 4388n],
  jet: [5945418n, 0n],
  fuel: [1869696n, 4862n],
} as const;

/** MPY53B's split-product rounding, including its signed remainder behavior. */
function multiply(x: bigint, y: bigint, scale: bigint): bigint {
  const wholeX = x / scale;
  const wholeY = y / scale;
  const remainderX = x % scale;
  const remainderY = y % scale;
  const cross =
    wholeX * remainderY +
    wholeY * remainderX +
    (remainderX * remainderY) / scale;
  return wholeX * wholeY + (cross + scale / 2n) / scale;
}

// Density is in hundredths; the returned alpha is scaled by 10^7.
function expansion(density: bigint, curve: Curve): bigint {
  if (curve === "transition") {
    const first = (26803206n * 10000n) / density;
    const second = (first * 10n * 10000n) / density;
    return (-336312n + (second + 5n) / 10n + 5n) / 10n;
  }
  const [k0, k1] = coefficients[curve];
  const linear = (k1 * 100000000n) / density;
  const first = (k0 * 1000000n) / density;
  const quadratic = (first * 10000n) / density;
  return (linear + quadratic + 500n) / 1000n;
}

// Delta is in hundredths °C; VCF is returned in millionths.
function volumeCorrection(alpha: bigint, delta: bigint): bigint {
  const alphaDelta = alpha * delta;
  const scaledDelta = (alphaDelta / 5n) * 4n;
  const square = multiply(alphaDelta, scaledDelta, 10000n);
  const exponent = -(alphaDelta + (square + 5n) / 10n) / 10n;
  let sum = 100000000n + exponent;
  let term = exponent;
  for (let order = 2n; order <= 6n; order++) {
    term = (multiply(exponent, term, 1000n) + 50n) / 100n / order;
    sum += term;
  }
  return (sum + 50n) / 100n;
}

/** Iterate one fixed correlation before checking whether its curve is valid. */
function converge(
  corrected: bigint,
  delta: bigint,
  curve: Curve,
): bigint | undefined {
  let density = curve === "transition" ? 77884n : corrected;
  let previous = 0n;
  const limit = curve === "transition" ? 40 : 20;
  const tolerance = curve === "transition" ? 70n : 50n;
  for (let iteration = 0; iteration < limit; iteration++) {
    const vcf = volumeCorrection(expansion(density, curve), delta);
    const next = (corrected * 10000000n) / vcf;
    const difference = next > previous ? next - previous : previous - next;
    if (difference < tolerance) return next;
    // The transition procedure averages the final two passes if it oscillates.
    if (iteration === limit - 1 && curve === "transition") {
      return (next + previous) / 2n;
    }
    previous = next;
    density = (next + 5n) / 10n;
  }
  return undefined;
}

/** Round decimal inputs half up without a binary near-tie falling below half. */
function roundInput(value: number, scale: number): bigint {
  const scaled = value * scale;
  return BigInt(Math.floor(scaled + 0.5 + Number.EPSILON * Math.abs(scaled)));
}

/**
 * Converts a glass-hydrometer reading using the original TAB53B procedure.
 * Callers validate finite inputs and temperature scope. Input density rounds
 * to 0.5 kg/m³, temperature to 0.05°C, and the final result to 0.1 kg/m³.
 * Returns undefined outside the supported density domain or on nonconvergence.
 */
export function table53bDensity(
  observed: number,
  temperature: number,
): number | undefined {
  const reading = roundInput(observed, 2) * 50n;
  if (reading < 65300n || reading > 107500n) return undefined;
  const delta =
    roundInput(Math.abs(temperature), 20) * (temperature < 0 ? -5n : 5n) -
    1500n;
  const sign = delta < 0n ? -5n : 5n;
  const glassLinear = (2300n * delta + sign) / 10n;
  const glassSquare = (2n * delta * delta + 500n) / 1000n;
  const glass = 1000000000n - glassLinear - glassSquare;
  const corrected = (multiply(reading * 10n, glass, 10000n) + 50n) / 100n;
  let curve: Curve =
    reading <= 77850n ? "gasoline" : reading <= 83850n ? "jet" : "fuel";

  // TAB53B restarts with new coefficients after a curve crossing; after two
  // curve attempts it uses the transition correlation rather than cycling.
  for (let attempt = 0; attempt < 3; attempt++) {
    const result = converge(corrected, delta, curve);
    if (result === undefined) {
      curve = "transition";
      continue;
    }
    // TAB53B LIM2/LIM1 are in thousandths, before final display rounding.
    // In particular, an exact unrounded 1075 is above its upper limit.
    if (result < 652934n || result > 1074982n) return undefined;
    const reference = (result + 5n) / 10n;
    const rounded = Number((result + 50n) / 100n) / 10;
    if (curve === "transition") return rounded;
    if (curve === "gasoline" && reference > 77850n) {
      curve = "jet";
    } else if (curve === "jet" && reference > 83850n) {
      if (attempt > 0 && reference < 83900n) return rounded;
      curve = "fuel";
    } else if (curve === "jet" && reference < 77900n) {
      curve = "gasoline";
    } else if (curve === "fuel" && reference < 83900n) {
      curve = "jet";
    } else if (reference >= 77050n && reference <= 78750n) {
      curve = "transition";
    } else {
      return rounded;
    }
    if (attempt === 1) curve = "transition";
  }
  return undefined;
}
