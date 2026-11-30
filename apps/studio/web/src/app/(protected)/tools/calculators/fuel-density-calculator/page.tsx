import { buildToolPageMetadata } from "@/lib/tools/metadata";
import FuelDensityCalculatorClient from "./client";

export const metadata = buildToolPageMetadata(
  "/tools/calculators/fuel-density-calculator",
);

export default function FuelDensityCalculatorPage() {
  return <FuelDensityCalculatorClient />;
}
