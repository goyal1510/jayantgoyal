import {
  readCapability,
  readProductAccess,
  readCapabilities,
} from "./access-queries";
import type { SupabaseClient } from "@supabase/supabase-js";

export type CapabilityKey = `${string}.${string}.${string}`;

export interface AccessDecision {
  allowed: boolean;
  error: string | null;
}

/**
 * Evaluate one server-owned IAM capability for the current Supabase session.
 * Database errors fail closed so callers never mistake an unavailable policy
 * service for an authorization grant.
 */
export async function checkCapability(
  supabase: SupabaseClient,
  capability: CapabilityKey,
): Promise<AccessDecision> {
  const { data, error } = await readCapability(supabase, capability);

  return {
    allowed: !error && data === true,
    error: error?.message ?? null,
  };
}

/** Evaluate active membership for the current user without trusting JWT roles. */
export async function checkProductAccess(
  supabase: SupabaseClient,
  productKey: string,
): Promise<AccessDecision> {
  const { data, error } = await readProductAccess(supabase, productKey);

  return {
    allowed: !error && data === true,
    error: error?.message ?? null,
  };
}

/** Return the live capability set used to shape authorized application UI. */
export async function listMyCapabilities(supabase: SupabaseClient) {
  const { data, error } = await readCapabilities(supabase);

  if (error) {
    return { capabilities: [] as CapabilityKey[], error: error.message };
  }

  return {
    capabilities: (data ?? []).map(
      (row: { capability_key: string }) => row.capability_key as CapabilityKey,
    ),
    error: null,
  };
}
