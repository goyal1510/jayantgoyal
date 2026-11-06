import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { readPolicyStatus, acceptPolicyReleases } from "./policies";

/** Shared authenticated policy endpoint; writes are same-origin and bind reviewed release IDs. */
export function policyRoute(
  createClient: () => Promise<SupabaseClient>,
  product: string,
) {
  async function client() {
    const supabase = await createClient();
    const result = await supabase.auth.getUser();
    return result.error || !result.data.user ? null : supabase;
  }
  return {
    async GET() {
      const supabase = await client();
      if (!supabase)
        return Response.json({ error: "Sign in required" }, { status: 401 });
      const result = await readPolicyStatus(supabase, product);
      return Response.json(
        result.error
          ? { error: "Policies are unavailable. Please retry." }
          : result.data,
        {
          status: result.error ? 503 : 200,
          headers: { "Cache-Control": "no-store" },
        },
      );
    },
    async POST(request: Request) {
      if (request.headers.get("origin") !== new URL(request.url).origin)
        return Response.json({ error: "Invalid origin" }, { status: 403 });
      const supabase = await client();
      if (!supabase)
        return Response.json({ error: "Sign in required" }, { status: 401 });
      let ids: unknown;
      try {
        ids = (await request.json()).ids;
      } catch {
        return Response.json({ error: "Invalid request" }, { status: 400 });
      }
      if (
        !Array.isArray(ids) ||
        ids.length > 20 ||
        ids.some((id) => typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id))
      )
        return Response.json({ error: "Invalid release IDs" }, { status: 400 });
      const result = await acceptPolicyReleases(supabase, product, ids);
      return Response.json(
        result.error
          ? { error: "Unable to record acceptance. Please retry." }
          : result.data?.conflict
            ? {
                error:
                  "Policies changed. Review the latest version before accepting.",
              }
            : { success: true },
        { status: result.error ? 503 : result.data?.conflict ? 409 : 200 },
      );
    },
  };
}
