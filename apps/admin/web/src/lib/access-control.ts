export interface AccessRole {
  key: string;
  name: string;
  description: string;
  product_key: "admin" | "studio";
  is_system: boolean;
  revision: string;
  capabilities: string[];
  assigned_count: number;
}
export interface AccessRule {
  id: string;
  name: string;
  capability_key: string;
  condition: "require_mfa" | "utc_hours";
  start_hour: number | null;
  end_hour: number | null;
  enabled: boolean;
  revision: string;
}
export interface AccessCatalog {
  roles: AccessRole[];
  capabilities: {
    key: string;
    product_key: string;
    resource: string;
    action: string;
    description: string;
  }[];
  rules: AccessRule[];
  audit: {
    id: string;
    action: string;
    subject_type: string;
    subject_key: string;
    actor_user_id: string;
    occurred_at: string;
  }[];
}
export type AccessChange =
  | {
      kind: "role";
      action: "save";
      key: string;
      name: string;
      description: string;
      product: "admin" | "studio";
      capabilities: string[];
      revision: string | null;
    }
  | {
      kind: "rule";
      action: "save";
      id: string | null;
      name: string;
      capability: string;
      condition: "require_mfa" | "utc_hours";
      start: number | null;
      end: number | null;
      enabled: boolean;
      revision: string | null;
    }
  | { kind: "role" | "rule"; action: "delete"; key: string; revision: string };

export function isProtectedCapability(key: string) {
  return key.startsWith("admin.access.") || key === "admin.console.enter";
}

/** Closed vocabulary: no SQL, JWT user metadata or arbitrary expressions can become authorization rules. */
export function parseAccessChange(body: unknown): AccessChange | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  if (b.kind !== "role" && b.kind !== "rule") return null;
  const uuid = (v: unknown) =>
    typeof v === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      v,
    );
  const revision =
    b.revision === null ||
    (typeof b.revision === "string" &&
      b.revision.length > 0 &&
      b.revision.length <= 64);
  if (!revision) return null;
  if (b.action === "delete") {
    if (
      typeof b.key !== "string" ||
      !b.revision ||
      (b.kind === "rule"
        ? !uuid(b.key)
        : !/^(admin|studio)\.[a-z][a-z0-9_]{0,63}$/.test(b.key))
    )
      return null;
    return {
      kind: b.kind,
      action: "delete",
      key: b.key,
      revision: b.revision as string,
    };
  }
  if (
    b.action !== "save" ||
    typeof b.name !== "string" ||
    !b.name.trim() ||
    b.name.trim().length > 100
  )
    return null;
  if (b.kind === "role") {
    if (
      (b.product !== "admin" && b.product !== "studio") ||
      typeof b.key !== "string" ||
      !new RegExp("^" + b.product + "\\.[a-z][a-z0-9_]{0,63}$").test(b.key) ||
      typeof b.description !== "string" ||
      b.description.length > 500 ||
      !Array.isArray(b.capabilities) ||
      b.capabilities.length > 100 ||
      b.capabilities.some(
        (v) =>
          typeof v !== "string" ||
          !/^[a-z_]+\.[a-z_]+\.[a-z_]+$/.test(v) ||
          v.startsWith("admin.access."),
      )
    )
      return null;
    return {
      kind: "role",
      action: "save",
      key: b.key,
      name: b.name.trim(),
      description: b.description.trim(),
      product: b.product,
      capabilities: [...new Set(b.capabilities)] as string[],
      revision: b.revision as string | null,
    };
  }
  if (
    (b.id !== null && !uuid(b.id)) ||
    (b.id === null) !== (b.revision === null) ||
    typeof b.capability !== "string" ||
    isProtectedCapability(b.capability) ||
    typeof b.enabled !== "boolean"
  )
    return null;
  if (b.condition === "require_mfa" && b.start === null && b.end === null) {
    return {
      kind: "rule",
      action: "save",
      id: b.id as string | null,
      name: b.name.trim(),
      capability: b.capability,
      condition: b.condition,
      start: null,
      end: null,
      enabled: b.enabled,
      revision: b.revision as string | null,
    };
  }
  if (
    b.condition === "utc_hours" &&
    Number.isInteger(b.start) &&
    Number.isInteger(b.end) &&
    (b.start as number) >= 0 &&
    (b.start as number) < (b.end as number) &&
    (b.end as number) <= 24
  ) {
    return {
      kind: "rule",
      action: "save",
      id: b.id as string | null,
      name: b.name.trim(),
      capability: b.capability,
      condition: b.condition,
      start: b.start as number,
      end: b.end as number,
      enabled: b.enabled,
      revision: b.revision as string | null,
    };
  }
  return null;
}
