import { MATH_AND_LOOKUP } from "./math-and-lookup";
import { TEXT_AND_DATES } from "./text-and-dates";
import { STATISTICS_AND_ARRAYS } from "./statistics-and-arrays";

type Expected = string | number | boolean | (string | number)[][];
export type FormulaCase = {
  name: string;
  formula: string;
  expected: Expected;
  range?: string;
  tolerance?: number;
};

/** Executable fixtures; vendor documentation alone never establishes compatibility. */
export const FORMULA_CASES: FormulaCase[] = [
  ...MATH_AND_LOOKUP,
  ...TEXT_AND_DATES,
  ...STATISTICS_AND_ARRAYS,
];
