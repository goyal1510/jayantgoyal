export function minor(value: unknown, allowNegative = false): string {
  if (
    typeof value !== "string" ||
    !(allowNegative ? /^-?\d+$/ : /^\d+$/).test(value)
  )
    throw new Error("Invalid monetary amount.");
  const n = BigInt(value);
  if (
    allowNegative
      ? n < -999999999999n || n > 999999999999n
      : n <= 0n || n > 999999999999n
  )
    throw new Error("Monetary amount is outside the supported range.");
  return n.toString();
}
export function date(value: unknown): string {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    new Date(value).toISOString().slice(0, 10) !== value
  )
    throw new Error("Enter a valid date.");
  return value;
}
export function month(value: unknown): string {
  if (typeof value !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(value))
    throw new Error("Enter a valid month.");
  return value + "-01";
}
