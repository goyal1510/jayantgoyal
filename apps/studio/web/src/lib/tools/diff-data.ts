import { diffLines } from "diff";

/** Computes line edits without cascading mismatches after an inserted line. */
export function textDiff(before: string, after: string): string {
  return diffLines(before, after)
    .map((part) =>
      part.value
        .split("\n")
        .filter((line, i, lines) => i < lines.length - 1 || line)
        .map((line) => `${part.added ? "+" : part.removed ? "-" : " "} ${line}`)
        .join("\n"),
    )
    .join("\n");
}
/** Compares arbitrary JSON values, including root scalars, arrays and null. */
export function jsonDiff(before: string, after: string): string {
  const changes: string[] = [];
  function compare(a: unknown, b: unknown, path: string, depth = 0) {
    if (depth > 100) throw new Error("JSON nesting exceeds 100 levels.");
    if (Object.is(a, b)) return;
    if (
      a &&
      b &&
      typeof a === "object" &&
      typeof b === "object" &&
      Array.isArray(a) === Array.isArray(b)
    ) {
      const left = a as Record<string, unknown>,
        right = b as Record<string, unknown>;
      for (const key of new Set([
        ...Object.keys(left),
        ...Object.keys(right),
      ])) {
        const next = `${path}/${key.replace(/~/g, "~0").replace(/\//g, "~1")}`;
        if (!Object.hasOwn(left, key))
          changes.push(`+ ${next}: ${JSON.stringify(right[key])}`);
        else if (!Object.hasOwn(right, key))
          changes.push(`- ${next}: ${JSON.stringify(left[key])}`);
        else compare(left[key], right[key], next, depth + 1);
      }
    } else
      changes.push(
        `~ ${path || "/"}: ${JSON.stringify(a)} → ${JSON.stringify(b)}`,
      );
  }
  compare(JSON.parse(before), JSON.parse(after), "");
  return changes.join("\n") || "No differences.";
}
