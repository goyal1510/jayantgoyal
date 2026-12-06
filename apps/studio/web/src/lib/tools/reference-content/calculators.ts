import { createToolReference } from "./create-tool-reference";
import type { ToolReferenceRegistry } from "./types";

export const calculatorToolReferences = {
  "/tools/calculators/fuel-density-calculator": createToolReference(
    "/tools/calculators/fuel-density-calculator",
    {
      summary:
        "Convert an observed petrol or diesel density and sample temperature to density at 15°C using the 1980 ASTM Table 53B calculation procedure and glass hydrometer correction.",
      useCases: [
        "Calculate a reference density from a petrol pump sample without a manual chart lookup.",
        "Compare samples measured at different temperatures on the same 15°C basis.",
      ],
      examples: [
        "Enter 745 kg/m³ and 30°C to calculate the sample’s reference density.",
        "Enter 830 kg/m³ and 15°C: the reference density remains 830.0 kg/m³.",
      ],
      considerations:
        "For glass hydrometers calibrated at 15°C, not digital density meters or API-gravity instruments. Supports 0–55°C and corrected densities of 653–1075 kg/m³. Commercial fuel names do not choose coefficients; reference density selects the Table B group. Rounds observed density to 0.5 kg/m³ and temperature to 0.05°C, applies the Table 53B intermediate rounding and truncation, and returns density to 0.1 kg/m³. Verify against the approved printed book before official recording. Density alone does not establish fuel quality or compliance.",
      faqs: [
        {
          question: "Why convert to 15°C?",
          answer:
            "Fuel density varies with temperature. A shared reference temperature allows readings taken under different conditions to be compared.",
        },
        {
          question: "Should I enter 0.745 or 745?",
          answer:
            "Enter 745 when the reading is 0.745 g/mL or kg/L. This calculator accepts kg/m³ only and includes the glass expansion correction automatically.",
        },
      ],
    },
  ),
  "/tools/calculators/math-evaluator": createToolReference(
    "/tools/calculators/math-evaluator",
    {
      summary:
        "Evaluate mathematical expressions with supported arithmetic operators, constants, and functions for quick calculations and development checks.",
      useCases: [
        "Check an expression without opening a full spreadsheet.",
        "Test sample formulas used in an application.",
      ],
      examples: [
        "Evaluate sqrt(144) + 8.",
        "Compare trigonometric output for a test angle.",
      ],
      considerations:
        "Confirm operator precedence, angle units, supported functions, numeric precision, and whether the result needs domain-specific rounding.",
    },
  ),
  "/tools/calculators/eta-calculator": createToolReference(
    "/tools/calculators/eta-calculator",
    {
      summary:
        "Estimate completion time from progress, elapsed time, or transfer-rate inputs while monitoring downloads, jobs, and repeatable tasks.",
      useCases: [
        "Estimate when a long-running local task may finish.",
        "Check the remaining duration shown by a progress interface.",
      ],
      examples: [
        "Estimate a download finish time from completed bytes and elapsed time.",
        "Calculate remaining duration for a batch-processing job.",
      ],
      considerations:
        "ETA assumes future speed resembles observed speed. Network variation, startup cost, retries, pauses, and nonlinear work can make the estimate inaccurate.",
    },
  ),
  "/tools/calculators/percentage-calculator": createToolReference(
    "/tools/calculators/percentage-calculator",
    {
      summary:
        "Calculate percentages, percentage change, and the value represented by a percentage for everyday comparisons and data checks.",
      useCases: [
        "Check a discount, increase, or completion percentage.",
        "Translate a part and total into a percentage.",
      ],
      examples: [
        "Calculate 18 percent of 250.",
        "Find the percentage change from 80 to 100.",
      ],
      considerations:
        "Choose the correct base value and distinguish percentage points from percent change. Apply required financial or reporting rounding separately.",
    },
  ),
  "/tools/calculators/chronometer": createToolReference(
    "/tools/calculators/chronometer",
    {
      summary:
        "Measure elapsed time with a simple browser chronometer for informal tasks, experiments, and workflow observations.",
      useCases: [
        "Time a manual development or review task.",
        "Capture rough duration for a repeatable activity.",
      ],
      examples: [
        "Measure how long a local build takes.",
        "Time a short usability exercise.",
      ],
      considerations:
        "Browser throttling, sleeping devices, tab suspension, and manual start or stop timing can affect precision. Use dedicated instrumentation for formal benchmarks.",
    },
  ),
} satisfies ToolReferenceRegistry;
