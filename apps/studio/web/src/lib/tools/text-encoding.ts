/** Converts Unicode scalar values, not UTF-16 surrogate halves. */
export function textToUnicode(text: string): string {
  return Array.from(
    text,
    (char) =>
      `U+${char.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}`,
  ).join(" ");
}
export function unicodeToText(input: string): string {
  return input
    .trim()
    .split(/\s+/)
    .map((token) => {
      if (!/^(?:U\+)?[\da-f]{1,6}$/i.test(token))
        throw new Error(
          "Enter space-separated Unicode code points such as U+1F680.",
        );
      const point = parseInt(token.replace(/^U\+/i, ""), 16);
      if (point > 0x10ffff || (point >= 0xd800 && point <= 0xdfff))
        throw new Error("Invalid Unicode scalar value.");
      return String.fromCodePoint(point);
    })
    .join("");
}
/** Masks short strings completely and never reveals a suffix when keepEnd is zero. */
export function obfuscateString(
  text: string,
  keepStart = 2,
  keepEnd = 2,
): string {
  if (
    ![keepStart, keepEnd].every(
      (n) => Number.isSafeInteger(n) && n >= 0 && n <= 1000,
    )
  )
    throw new Error(
      "Visible character counts must be integers between 0 and 1,000.",
    );
  const chars = Array.from(text);
  if (chars.length <= keepStart + keepEnd) return "*".repeat(chars.length);
  return (
    chars.slice(0, keepStart).join("") +
    "*".repeat(chars.length - keepStart - keepEnd) +
    (keepEnd ? chars.slice(-keepEnd).join("") : "")
  );
}
