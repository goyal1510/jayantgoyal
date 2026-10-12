import type { FinanceData } from "./types";
/** User-session APIs; financial input is never stored in local browser caches. */
export async function loadFinance(
  params: URLSearchParams,
  signal?: AbortSignal,
): Promise<FinanceData> {
  const response = await fetch(`/api/finance?${params}`, {
    signal,
    cache: "no-store",
  });
  const body = await response.json();
  if (!response.ok)
    throw new Error(body.error || "Unable to load finance data.");
  return body;
}
export async function saveFinance(
  action: string,
  payload: Record<string, unknown>,
): Promise<void> {
  const response = await fetch("/api/finance", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...payload }),
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "Unable to save changes.");
}
