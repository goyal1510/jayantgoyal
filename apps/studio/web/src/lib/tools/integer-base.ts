/** Converts exact integers and rejects invalid/partially parsed digits. */
export function convertBase(
  value: string,
  fromBase: number,
  toBase: number,
): string {
  if (
    ![fromBase, toBase].every((n) => Number.isInteger(n) && n >= 2 && n <= 36)
  )
    throw new Error("Bases must be between 2 and 36.");
  const input = value.trim().toUpperCase();
  const negative = input.startsWith("-");
  const digits = input.replace(/^[+-]/, "");
  if (!digits) throw new Error("Enter an integer.");
  let result = 0n;
  for (const char of digits) {
    const digit = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ".indexOf(char);
    if (digit < 0 || digit >= fromBase)
      throw new Error(`Invalid digit for base ${fromBase}.`);
    result = result * BigInt(fromBase) + BigInt(digit);
  }
  return (negative ? -result : result).toString(toBase).toUpperCase();
}
