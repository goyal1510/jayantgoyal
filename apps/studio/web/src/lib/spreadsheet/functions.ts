import type { TrustedFunction } from "./engine/adapter";

/** Versioned, deterministic application function used to verify the extension boundary. */
export const JAYANT_CUSTOM: TrustedFunction = {
  name: "JAYANT_CUSTOM",
  version: 1,
  description: "Adds exactly two finite numbers.",
  calculate: (...args) =>
    args.length === 2 &&
    args.every((value) => typeof value === "number" && Number.isFinite(value))
      ? (args[0] as number) + (args[1] as number)
      : "#VALUE!",
};
