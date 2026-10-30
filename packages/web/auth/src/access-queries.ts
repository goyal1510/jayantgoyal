import "server-only";
import { eq, asc } from "drizzle-orm";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  iamCurrentCapabilities,
  iamCurrentProducts,
} from "@jayantgoyal/database/schema";
import { runData } from "./data";

/** Read caller-filtered live IAM views; no RPC or custom SQL function is used. */
export function readCapability(client: SupabaseClient, key: string) {
  return runData(
    client,
    async (tx) =>
      (
        await tx
          .select({ key: iamCurrentCapabilities.capability_key })
          .from(iamCurrentCapabilities)
          .where(eq(iamCurrentCapabilities.capability_key, key))
          .limit(1)
      ).length === 1,
  );
}

export function readProductAccess(client: SupabaseClient, key: string) {
  return runData(
    client,
    async (tx) =>
      (
        await tx
          .select({ key: iamCurrentProducts.product_key })
          .from(iamCurrentProducts)
          .where(eq(iamCurrentProducts.product_key, key))
          .limit(1)
      ).length === 1,
  );
}

export function readCapabilities(client: SupabaseClient) {
  return runData(client, (tx) =>
    tx
      .select()
      .from(iamCurrentCapabilities)
      .orderBy(asc(iamCurrentCapabilities.capability_key)),
  );
}
