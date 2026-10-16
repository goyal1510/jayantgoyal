type Fraction = { numerator: bigint; denominator: bigint };
function fraction(numerator: bigint, denominator = 1n): Fraction {
  if (denominator === 0n) throw new Error("Cannot divide by zero.");
  if (denominator < 0n) {
    numerator = -numerator;
    denominator = -denominator;
  }
  let a = numerator < 0n ? -numerator : numerator,
    b = denominator;
  while (b) {
    const remainder = a % b;
    a = b;
    b = remainder;
  }
  return {
    numerator: numerator / (a || 1n),
    denominator: denominator / (a || 1n),
  };
}
/** Evaluates bounded arithmetic exactly, then rounds once to currency minor units.
 * The record kind determines direction; negative results become positive with a warning. */
export function calculateRecordAmount(
  expression: string,
  currency: string,
): { minor: string; negative: boolean; rounded: boolean } {
  if (!expression.trim() || expression.length > 200)
    throw new Error("Enter an amount or calculation of up to 200 characters.");
  const tokens =
    expression
      .replace(/−/g, "-")
      .replace(/×/g, "*")
      .replace(/÷/g, "/")
      .match(/\d+(?:\.\d*)?|\.\d+|[()+\-*/]|\S/g) ?? [];
  let index = 0;
  function parse(minimum = 0, depth = 0): Fraction {
    if (depth > 24) throw new Error("Calculation is too deeply nested.");
    const token = tokens[index++];
    let left: Fraction;
    if (token === "+" || token === "-") {
      left = parse(3, depth + 1);
      if (token === "-") left = fraction(-left.numerator, left.denominator);
    } else if (token === "(") {
      left = parse(0, depth + 1);
      if (tokens[index++] !== ")") throw new Error("Close the parenthesis.");
    } else if (token && /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(token)) {
      const [whole, decimal = ""] = token.split(".");
      left = fraction(
        BigInt((whole || "0") + decimal),
        10n ** BigInt(decimal.length),
      );
    } else throw new Error("Use numbers, +, −, ×, ÷ and parentheses.");
    while (index < tokens.length) {
      const op = tokens[index]!;
      const precedence =
        op === "+" || op === "-" ? 1 : op === "*" || op === "/" ? 2 : -1;
      if (precedence < minimum) break;
      index++;
      const right = parse(precedence + 1, depth + 1);
      if (op === "+")
        left = fraction(
          left.numerator * right.denominator +
            right.numerator * left.denominator,
          left.denominator * right.denominator,
        );
      else if (op === "-")
        left = fraction(
          left.numerator * right.denominator -
            right.numerator * left.denominator,
          left.denominator * right.denominator,
        );
      else if (op === "*")
        left = fraction(
          left.numerator * right.numerator,
          left.denominator * right.denominator,
        );
      else
        left = fraction(
          left.numerator * right.denominator,
          left.denominator * right.numerator,
        );
    }
    return left;
  }
  const value = parse();
  if (index !== tokens.length)
    throw new Error("Check the calculation for missing operators or brackets.");
  const negative = value.numerator < 0n;
  const absolute = negative ? -value.numerator : value.numerator;
  const scaled = absolute * (currency === "JPY" ? 1n : 100n);
  const result = (scaled * 2n + value.denominator) / (value.denominator * 2n);
  if (result === 0n)
    throw new Error("The record amount must be greater than zero.");
  if (result > 999999999999n) throw new Error("Amount is too large.");
  return {
    minor: result.toString(),
    negative,
    rounded: scaled % value.denominator !== 0n,
  };
}
