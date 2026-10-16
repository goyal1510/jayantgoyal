import { expect, it } from "vitest";
import { calculateRecordAmount } from "./amount-expression";
it("calculates decimals exactly with precedence and brackets", () => {
  expect(calculateRecordAmount("0.1 + 0.2", "INR").minor).toBe("30");
  expect(calculateRecordAmount("(100 + 50) / 3", "INR").minor).toBe("5000");
  expect(calculateRecordAmount("10 + 5 × 2", "INR").minor).toBe("2000");
});
it("normalizes negative results and flags their original sign", () => {
  expect(calculateRecordAmount("50 - 100", "INR")).toEqual({
    minor: "5000",
    negative: true,
    rounded: false,
  });
  expect(calculateRecordAmount("-(-10)", "INR").negative).toBe(false);
});
it("rounds only the final result using the currency precision", () => {
  expect(calculateRecordAmount("10 / 3", "INR")).toEqual({
    minor: "333",
    negative: false,
    rounded: true,
  });
  expect(calculateRecordAmount("1.005", "INR").minor).toBe("101");
  expect(calculateRecordAmount("5 / 2", "JPY").minor).toBe("3");
});
it("rejects zero, division by zero, invalid or unsafe expressions and oversized amounts", () => {
  for (const expression of [
    "",
    "1/0",
    "2-2",
    "0.001",
    "1..2",
    "1 2",
    "alert(1)",
    "2**2",
    "10000000000",
    "(".repeat(30) + "1" + ")".repeat(30),
  ])
    expect(() => calculateRecordAmount(expression, "INR")).toThrow();
});
