import { expect, it } from "vitest";
import { evaluateMath } from "./math-expression";

it("uses relative percentages for addition and subtraction in the calculator", () => {
  expect(evaluateMath("100 + 18%", "calculator").result).toBe(118);
  expect(evaluateMath("200 - 15%", "calculator").result).toBe(170);
  expect(evaluateMath("200 * 15%", "calculator").result).toBe(30);
});

it("preserves modulo for the existing expression tool", () => {
  expect(evaluateMath("18 % 7").result).toBe(4);
  expect(evaluateMath("18 % 7", "calculator").result).toBeNull();
  expect(evaluateMath("constructor(1)", "calculator").result).toBeNull();
});
