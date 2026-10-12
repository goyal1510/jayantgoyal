const UUID = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;
export function uuid(value: unknown): string {
  if (typeof value !== "string" || !UUID.test(value))
    throw new Error("Select a valid item.");
  return value;
}
export function optionalUuid(value: unknown): string | null {
  return value === null || value === undefined || value === ""
    ? null
    : uuid(value);
}
export function text(value: unknown, max = 120): string {
  if (typeof value !== "string" || !value.trim() || value.length > max)
    throw new Error(`Enter text of 1–${max} characters.`);
  return value.trim();
}
export function choice<T extends string>(
  value: unknown,
  choices: readonly T[],
): T {
  if (typeof value !== "string" || !choices.includes(value as T))
    throw new Error("Invalid selection.");
  return value as T;
}
