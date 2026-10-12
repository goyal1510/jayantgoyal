import type { NextRequest } from "next/server";
/** Matches the browser origin to the serving proxy host, including private Codespaces forwarding. */
export function isSameOriginMutation(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const forwardedHost = request.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim();
  const protocol =
    request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() ??
    new URL(request.url).protocol.replace(":", "");
  try {
    const target = forwardedHost
      ? new URL(`${protocol}://${forwardedHost}`)
      : new URL(request.url);
    if (
      !["http:", "https:"].includes(target.protocol) ||
      target.username ||
      target.password
    )
      return false;
    return origin === target.origin;
  } catch {
    return false;
  }
}
