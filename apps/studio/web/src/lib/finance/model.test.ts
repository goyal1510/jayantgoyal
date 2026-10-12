import { expect, it } from "vitest";
import { parseMoney, money, amountInput } from "./money";
import { categoryPath, categorySubtree, activeCategory } from "./categories";
import { date, minor, month } from "./validation";
import type { FinanceCategory } from "./types";
it("uses exact minor units for decimals and negative opening balances", () => {
  expect(parseMoney("0.10", "INR")).toBe("10");
  expect(parseMoney("-100.25", "INR", true)).toBe("-10025");
  expect(amountInput("-1", "INR")).toBe("-0.01");
  expect(money("-1", "INR")).toBe("-₹0.01");
});
it("rejects excess precision, partial numbers and invalid currencies' fractions", () => {
  for (const value of ["1.001", "1x", "1e3", "", "1,00"])
    expect(() => parseMoney(value, "INR")).toThrow();
  expect(() => parseMoney("1.50", "JPY")).toThrow();
  expect(() => minor("-1")).toThrow();
  expect(() => minor("0")).toThrow();
});
it("formats huge balances without floating-point loss", () => {
  expect(money("90071992547409931", "INR")).toContain(".31");
  expect(amountInput("90071992547409931", "INR")).toBe("900719925474099.31");
});
it("validates calendar dates and monthly boundaries", () => {
  expect(() => date("2026-02-30")).toThrow();
  expect(() => month("2026-13")).toThrow();
  expect(month("2026-10")).toBe("2026-10-01");
});
it("walks nested categories and excludes archived ancestors", () => {
  const rows: FinanceCategory[] = [
    {
      id: "a",
      parent_id: null,
      name: "Living",
      kind: "expense",
      icon: "home",
      color: "sage",
      position: 0,
      archived: true,
      actual_minor: "0",
    },
    {
      id: "b",
      parent_id: "a",
      name: "Food",
      kind: "expense",
      icon: "food",
      color: "sage",
      position: 0,
      archived: false,
      actual_minor: "0",
    },
    {
      id: "c",
      parent_id: "b",
      name: "Groceries",
      kind: "expense",
      icon: "food",
      color: "sage",
      position: 0,
      archived: false,
      actual_minor: "0",
    },
  ];
  expect(categoryPath("c", rows)).toBe("Living / Food / Groceries");
  expect(categorySubtree("a", rows)).toEqual(["a", "b", "c"]);
  expect(activeCategory(rows[2]!, rows)).toBe(false);
});

it("rounds decimal display without changing stored amounts", () => {
  expect(money("150", "INR", false)).toBe("₹2");
  expect(money("149", "INR", false)).toBe("₹1");
  expect(money("-150", "INR", false)).toBe("-₹2");
});
