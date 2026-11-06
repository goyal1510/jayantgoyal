import "server-only";
import { createHash } from "node:crypto";
import { and, eq, desc, inArray } from "drizzle-orm";
import type { SupabaseClient } from "@supabase/supabase-js";
import { iamPolicyVersions as policies } from "@jayantgoyal/database/schema";
import { requireCapability } from "@jayantgoyal/database";
import { runData } from "@jayantgoyal/web-auth/data";
import { lockPolicies } from "@jayantgoyal/web-auth/policies";
import {
  POLICY_KEYS,
  type PolicyRelease,
} from "@jayantgoyal/web-auth/policy-contract";

function policyFingerprint(row: PolicyRelease) {
  return createHash("sha256")
    .update(
      JSON.stringify([
        row.version,
        row.title,
        row.summary,
        row.content,
        row.effective_at,
        row.is_required,
        row.published_at,
      ]),
    )
    .digest("hex");
}
/** Live capability, immutable published rows, optimistic drafts and atomic publication. */
export function policyReleases(client: SupabaseClient, input?: unknown) {
  return runData(
    client,
    async (tx) => {
      await requireCapability(tx, "admin.policies.manage");
      if (input === undefined) {
        const rows = await tx
          .select()
          .from(policies)
          .where(inArray(policies.policy_key, [...POLICY_KEYS]))
          .orderBy(desc(policies.created_at))
          .limit(200);
        return {
          rows: rows.map((row) => ({
            ...row,
            fingerprint: policyFingerprint(row),
          })),
        };
      }
      const body = input as Record<string, unknown>;
      if (!body || typeof body !== "object") throw new Error("Invalid request");
      if (!["create", "save", "publish"].includes(String(body.action)))
        throw new Error("Invalid action");
      const value = body.values as Record<string, unknown>;
      if (
        !value ||
        !["auth", "studio"].includes(String(value.product_key)) ||
        !POLICY_KEYS.includes(value.policy_key as never) ||
        typeof value.is_required !== "boolean"
      )
        throw new Error("Invalid policy");
      const fields: Record<string, string> = {};
      for (const [key, max] of Object.entries({
        version: 80,
        title: 200,
        summary: 1000,
        content: 100000,
        effective_at: 40,
      })) {
        const val = value[key];
        if (typeof val !== "string" || !val.trim() || val.length > max)
          throw new Error("Invalid policy field");
        fields[key] = val.trim();
      }
      if (
        !/^[a-zA-Z0-9._-]+$/.test(fields.version!) ||
        !Number.isFinite(Date.parse(fields.effective_at!))
      )
        throw new Error("Invalid version or date");
      const draft = {
        product_key: String(value.product_key),
        policy_key: String(value.policy_key),
        version: fields.version!,
        title: fields.title!,
        summary: fields.summary!,
        content: fields.content!,
        effective_at: new Date(fields.effective_at!).toISOString(),
        is_required: value.is_required,
      };
      await lockPolicies(tx);
      if (body.action === "create") {
        const [row] = await tx.insert(policies).values(draft).returning();
        return { row };
      }
      const [existing] = await tx
        .select()
        .from(policies)
        .where(eq(policies.id, String(body.id)))
        .for("update");
      if (!existing || existing.published_at)
        return {
          conflict:
            "Published versions cannot be edited. Create a new version.",
        };
      if (policyFingerprint(existing) !== body.fingerprint)
        return {
          conflict:
            "This draft changed in another session. Reload before saving.",
        };
      if (
        existing.product_key !== draft.product_key ||
        existing.policy_key !== draft.policy_key ||
        existing.version !== draft.version
      )
        return {
          conflict: "The document and version of a draft cannot change.",
        };
      const [row] = await tx
        .update(policies)
        .set({
          ...draft,
          ...(body.action === "publish"
            ? { published_at: new Date().toISOString() }
            : {}),
        })
        .where(
          and(
            eq(policies.id, existing.id),
            eq(policies.version, existing.version),
          ),
        )
        .returning();
      return { row };
    },
    true,
  );
}
