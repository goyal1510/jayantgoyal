import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { runStudioCommand } from "../../apps/studio/web/src/lib/database/commands";
import { consumeRateLimit } from "../../apps/portfolio/web/src/lib/contact/rate-limit-data";
import { closeApplicationDatabases } from "../../packages/web/auth/src/database";
import { projectRef } from "./linked";

function use(product: "studio" | "portfolio") {
  const local = parseEnv(
    readFileSync(`apps/${product}/web/.env.local`, "utf8"),
  );
  const value = local.APP_DATABASE_URL;
  if (!value || new URL(value).username !== `jg_${product}.${projectRef}`)
    throw new Error(
      "Linked validation requires the canonical restricted application login.",
    );
  process.env.APP_DATABASE_URL = value;
}

/** Use the test user's real JWT; production code still performs live user and signature verification. */
export function linkedGameAction(
  url: string,
  publishableKey: string,
  token: string,
  args: Record<string, unknown>,
) {
  if (new URL(url).hostname !== `${projectRef}.supabase.co`)
    throw new Error("Wrong linked test project.");
  use("studio");
  const sdk = createClient(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const client = {
    auth: {
      getSession: async () => ({
        data: { session: { access_token: token } },
        error: null,
      }),
      getUser: (jwt: string) => sdk.auth.getUser(jwt),
      getClaims: (jwt: string) => sdk.auth.getClaims(jwt),
    },
  } as unknown as SupabaseClient;
  return runStudioCommand(client, "studio.record_game_action", args, true);
}

export function linkedContactAttempt(key: string) {
  use("portfolio");
  return consumeRateLimit(key);
}
export { closeApplicationDatabases as closeLinkedCommands };
