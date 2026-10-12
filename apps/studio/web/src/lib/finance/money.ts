export const CURRENCIES = [
  "INR",
  "USD",
  "EUR",
  "GBP",
  "JPY",
  "AUD",
  "CAD",
] as const;
function currencyDigits(currency: string): number {
  return currency === "JPY" ? 0 : 2;
}
/** Parses decimal text into exact minor units; floating-point arithmetic is never used. */
export function parseMoney(
  input: string,
  currency: string,
  allowNegative = false,
): string {
  const digits = currencyDigits(currency);
  const pattern = new RegExp(
    `^${allowNegative ? "-?" : ""}\\d{1,12}${digits ? `(?:\\.\\d{1,${digits}})?` : ""}$`,
  );
  if (!pattern.test(input.trim()))
    throw new Error(`Enter an amount with up to ${digits} decimal places.`);
  const negative = input.trim().startsWith("-");
  const [whole, fraction = ""] = input.trim().replace(/^-/, "").split(".");
  const value =
    BigInt(whole!) * 10n ** BigInt(digits) +
    BigInt(fraction.padEnd(digits, "0") || "0");
  if (value > 999999999999n) throw new Error("Amount is too large.");
  return ((negative ? -1n : 1n) * value).toString();
}
/** Formats arbitrarily large derived balances without converting them to Number. */
export function money(
  value: string | number,
  currency: string,
  showDecimals = true,
): string {
  const amount = BigInt(value),
    negative = amount < 0n,
    absolute = negative ? -amount : amount;
  const digits = currencyDigits(currency),
    scale = 10n ** BigInt(digits);
  const formatter = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: showDecimals ? digits : 0,
    maximumFractionDigits: showDecimals ? digits : 0,
  });
  return (
    (negative ? "-" : "") +
    formatter
      .formatToParts(showDecimals ? absolute / scale : (absolute + scale / 2n) / scale)
      .map((part) =>
        part.type === "fraction"
          ? (absolute % scale).toString().padStart(digits, "0")
          : part.value,
      )
      .join("")
  );
}
export function amountInput(value: string | number, currency: string): string {
  const n = BigInt(value),
    digits = currencyDigits(currency),
    scale = 10n ** BigInt(digits),
    absolute = n < 0n ? -n : n;
  return `${n < 0n ? "-" : ""}${absolute / scale}${digits ? "." + (absolute % scale).toString().padStart(digits, "0") : ""}`;
}
