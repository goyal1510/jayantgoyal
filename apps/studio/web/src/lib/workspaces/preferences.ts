import { validTimeZone } from "@/lib/scratchpad/due";
import { choice, optionalUuid } from "./validation";

/** Validates a small per-surface settings vocabulary; arbitrary fields are not stored. */
export function workspacePreferences(
  surface: string,
  value: Record<string, unknown>,
): Record<string, unknown> {
  if (surface === "files")
    return {
      view: choice(value.view, ["list", "grid"]),
      sort: choice(value.sort, ["name", "date", "size", "type"]),
      order: choice(value.order, ["asc", "desc"]),
    };
  if (surface === "scratchpad")
    return {
      view: choice(value.view, ["board", "list"]),
      ...(value.time_zone ? { time_zone: validTimeZone(value.time_zone) } : {}),
      selected_board: optionalUuid(value.selected_board),
    };
  throw new Error("Unknown workspace.");
}
