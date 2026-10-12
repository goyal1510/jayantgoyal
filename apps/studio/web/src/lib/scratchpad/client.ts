import type { BoardData } from "./types";
export async function loadBoard(
  params: URLSearchParams,
  signal?: AbortSignal,
): Promise<BoardData> {
  const r = await fetch(`/api/scratchpad?${params}`, {
    signal,
    cache: "no-store",
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || "Unable to load board.");
  return data;
}
/** Saves through owner-bound APIs and keeps failures visible to the caller. */
export async function saveBoard(
  action: string,
  payload: Record<string, unknown>,
): Promise<{ id?: string }> {
  const r = await fetch("/api/scratchpad", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...payload }),
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || "Unable to save board.");
  return data;
}
export async function saveBoardPreferences(
  preferences: Record<string, unknown>,
): Promise<void> {
  const r = await fetch("/api/preferences", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ surface: "scratchpad", preferences }),
  });
  if (!r.ok) throw new Error("Unable to save board preferences.");
}
