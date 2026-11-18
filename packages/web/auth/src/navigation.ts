import { buildAuthAccountSecurityUrl } from "./entry";

/** Discovery hint only; Admin must still authorize every destination request. */
export async function readAdminNavigationAccess(
  requestUrl: string,
  signal: AbortSignal,
): Promise<boolean> {
  try {
    const response = await fetch(
      new URL("/api/apps", buildAuthAccountSecurityUrl({ requestUrl })),
      {
        credentials: "include",
        cache: "no-store",
        signal,
      },
    );
    if (!response.ok || signal.aborted) return false;
    const payload: unknown = await response.json();
    return (
      !signal.aborted &&
      typeof payload === "object" &&
      payload !== null &&
      "isAuthenticated" in payload &&
      payload.isAuthenticated === true &&
      "hasAdminAccess" in payload &&
      payload.hasAdminAccess === true
    );
  } catch {
    return false;
  }
}
