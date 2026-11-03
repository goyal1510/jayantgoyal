import type { RuntimeProduct } from "./rls";

/**
 * Observe the full transaction, including pool wait and commit/rollback. Emit only
 * slow successes and failures, with no SQL, identity, parameters or error messages.
 * This is a diagnostic signal, not a sample suitable for overall latency percentiles.
 */
export async function observeTransaction<T>(
  product: RuntimeProduct,
  mode: "public" | "user" | "backend",
  work: () => Promise<T>,
): Promise<T> {
  const start = performance.now();
  let outcome: "ok" | "error" = "ok";
  let sqlstate: string | undefined;
  try {
    return await work();
  } catch (error) {
    outcome = "error";
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      typeof error.code === "string" &&
      /^[0-9A-Z]{5}$/.test(error.code)
    ) {
      sqlstate = error.code;
    }
    throw error;
  } finally {
    const durationMs = Math.round(performance.now() - start);
    if (outcome === "error" || durationMs >= 500) {
      try {
        console.warn(
          JSON.stringify({
            event: "database.transaction",
            product,
            mode,
            outcome,
            duration_ms: durationMs,
            ...(sqlstate ? { sqlstate } : {}),
          }),
        );
      } catch {
        // Logging must never turn a committed write into a client-visible failure.
      }
    }
  }
}
