import { parseDocument, stringify as stringifyYaml } from "yaml";
import { parse as parseToml, stringify as stringifyToml } from "smol-toml";

type Format = "json" | "yaml" | "toml";

function checkValue(value: unknown, depth = 0): void {
  if (depth > 100) throw new Error("Document nesting exceeds 100 levels.");
  if (
    typeof value === "number" &&
    (!Number.isFinite(value) ||
      (Number.isInteger(value) && !Number.isSafeInteger(value)))
  ) {
    throw new Error(
      "Numbers must be finite and integers must be within the safe integer range.",
    );
  }
  if (value && typeof value === "object") {
    for (const child of Object.values(value)) checkValue(child, depth + 1);
  }
}

/** Parses one bounded document, rejecting ambiguous keys and unsafe numbers. */
function parse(input: string, format: Format): unknown {
  if (input.length > 100_000)
    throw new Error("Use 100,000 characters or fewer.");
  let value: unknown;
  if (format === "json") value = JSON.parse(input);
  else if (format === "toml") value = parseToml(input);
  else {
    const document = parseDocument(input, { uniqueKeys: true });
    if (document.errors.length) throw new Error(document.errors[0]!.message);
    value = document.toJS({ maxAliasCount: 50 });
  }
  checkValue(value);
  return value;
}

/** Converts values without silently dropping unsupported TOML values. */
export function convertStructured(
  input: string,
  from: Format,
  to: Format,
): string {
  const value = parse(input, from);
  if (to === "json") return JSON.stringify(value, null, 2);
  if (to === "yaml") return stringifyYaml(value);
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("TOML requires a root object.");
  function rejectNull(value: unknown): void {
    if (value === null) throw new Error("TOML cannot represent null. Remove null values explicitly before conversion.");
    if (value && typeof value === "object") Object.values(value).forEach(rejectNull);
  }
  rejectNull(value);
  return stringifyToml(value as Record<string, unknown>);
}

/** Formats or minifies JSON while rejecting unsafe numeric round trips. */
export function formatJson(input: string, minify = false): string {
  return JSON.stringify(parse(input, "json"), null, minify ? undefined : 2);
}
