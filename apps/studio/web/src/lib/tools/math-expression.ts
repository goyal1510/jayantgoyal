const functions: Record<string, (...args: number[]) => number> = {
  sqrt: Math.sqrt,
  cos: Math.cos,
  sin: Math.sin,
  tan: Math.tan,
  abs: Math.abs,
  log: Math.log,
  exp: Math.exp,
  pow: Math.pow,
  min: Math.min,
  max: Math.max,
};
/** Parses arithmetic without executing JavaScript. Input and recursion are bounded. */
export function evaluateMath(
  expression: string,
  mode: "expression" | "calculator" = "expression",
): {
  result: number | null;
  error: string | null;
} {
  try {
    if (expression.length > 2000)
      throw new Error("Use an expression of 2,000 characters or fewer.");
    const tokens =
      expression.match(
        /(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|[a-z]+|\*\*|[()+\-*/%,^]|\S/gi,
      ) ?? [];
    let index = 0;
    function parse(
      minPrecedence = 0,
      depth = 0,
    ): { value: number; percent: boolean } {
      if (depth > 50) throw new Error("Expression is too deeply nested.");
      const token = tokens[index++];
      let left: number;
      let percent = false;
      if (token === "+" || token === "-") {
        const operand = parse(3, depth + 1);
        left = (token === "-" ? -1 : 1) * operand.value;
        percent = operand.percent;
      } else if (token === "(") {
        const operand = parse(0, depth + 1);
        left = operand.value;
        percent = operand.percent;
        if (tokens[index++] !== ")")
          throw new Error("Expected closing parenthesis.");
      } else if (token && Object.hasOwn(functions, token.toLowerCase())) {
        if (tokens[index++] !== "(")
          throw new Error("Expected function arguments.");
        const args = [parse(0, depth + 1).value];
        while (tokens[index] === ",") {
          index++;
          args.push(parse(0, depth + 1).value);
        }
        if (tokens[index++] !== ")")
          throw new Error("Expected closing parenthesis.");
        const name = token.toLowerCase();
        if (
          (name === "pow" && args.length !== 2) ||
          (!["min", "max", "pow"].includes(name) && args.length !== 1)
        )
          throw new Error("Incorrect number of function arguments.");
        left = functions[name]!(...args);
      } else if (token === "pi") left = Math.PI;
      else if (token === "e") left = Math.E;
      else if (token && /^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(token))
        left = Number(token);
      else
        throw new Error(
          "Expected a number, supported function, or parenthesis.",
        );
      while (index < tokens.length) {
        const op = tokens[index]!;
        if (mode === "calculator" && op === "%" && !percent) {
          index++;
          left /= 100;
          percent = true;
          continue;
        }
        if (mode === "calculator" && op === "%") break;
        const precedence = ["+", "-"].includes(op)
          ? 1
          : ["*", "/", "%"].includes(op)
            ? 2
            : ["^", "**"].includes(op)
              ? 3
              : -1;
        if (precedence < minPrecedence) break;
        index++;
        const operand = parse(
          precedence + (precedence === 3 ? 0 : 1),
          depth + 1,
        );
        // A percentage on the right of addition or subtraction applies to the subtotal.
        const right =
          operand.percent && (op === "+" || op === "-")
            ? left * operand.value
            : operand.value;
        percent = false;
        left =
          op === "+"
            ? left + right
            : op === "-"
              ? left - right
              : op === "*"
                ? left * right
                : op === "/"
                  ? left / right
                  : op === "%"
                    ? left % right
                    : left ** right;
      }
      return { value: left, percent };
    }
    const result = parse().value;
    if (index !== tokens.length || !Number.isFinite(result))
      throw new Error("Expression must produce one finite number.");
    return { result, error: null };
  } catch (error) {
    return {
      result: null,
      error: error instanceof Error ? error.message : "Invalid expression.",
    };
  }
}
