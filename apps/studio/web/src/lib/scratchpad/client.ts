import type { BoardData } from "./types";

/** Retains HTTP status so the panel distinguishes access denial from a retryable outage. */
export class ScratchpadLoadError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ScratchpadLoadError";
  }
}

export async function loadBoard(
  params: URLSearchParams,
  signal?: AbortSignal,
): Promise<BoardData> {
  const r = await fetch(`/api/scratchpad?${params}`, {
    signal,
    cache: "no-store",
  });
  const data = await r.json().catch(() => null);
  if (!r.ok) {
    const message =
      r.status === 401
        ? "Sign in again to access your boards."
        : r.status === 403
          ? data?.error === "Studio access is not assigned."
            ? "Studio access is not assigned to this account. An administrator needs to enable it before you can view or create boards."
            : data?.error ===
                "You must accept the Terms and Conditions to use this feature."
              ? "Review the required terms in Studio before viewing or creating boards."
              : "This account does not have permission to view or create boards."
          : "Boards are temporarily unavailable. Please try again.";
    throw new ScratchpadLoadError(r.status, message);
  }
  if (!data || !Array.isArray(data.boards) || !Array.isArray(data.statuses)) {
    throw new ScratchpadLoadError(
      503,
      "Boards are temporarily unavailable. Please try again.",
    );
  }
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
