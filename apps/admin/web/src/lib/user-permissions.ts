export type PermissionOverride = "inherit" | "allow" | "deny";
export interface UserPermissionRow {
  key: string;
  product_key: string;
  resource: string;
  action: string;
  description: string;
  role_sources: string[];
  override: "allow" | "deny" | null;
  override_revision: string | null;
  admitted: boolean;
  requires_mfa: boolean;
  time_allowed: boolean;
}
export interface UserPermissionSnapshot {
  rows: UserPermissionRow[];
  revision: string;
}
export interface OverrideChange {
  user_id: string;
  revision: string;
  changes: { key: string; effect: PermissionOverride }[];
}
export function isUserId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    )
  );
}
/** Three states preserve the distinction between no exception and an explicit denial. */
export function parseOverrideChange(value: unknown): OverrideChange | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  if (
    !isUserId(v.user_id) ||
    typeof v.revision !== "string" ||
    !/^[a-f0-9]{64}$/.test(v.revision) ||
    !Array.isArray(v.changes) ||
    v.changes.length < 1 ||
    v.changes.length > 100
  )
    return null;
  const changes: OverrideChange["changes"] = [];
  for (const item of v.changes) {
    if (!item || typeof item !== "object") return null;
    const c = item as Record<string, unknown>;
    if (
      typeof c.key !== "string" ||
      !/^[a-z_]+\.[a-z_]+\.[a-z_]+$/.test(c.key) ||
      c.key.startsWith("admin.access.") ||
      c.key === "admin.console.enter" ||
      !["inherit", "allow", "deny"].includes(String(c.effect)) ||
      changes.some((x) => x.key === c.key)
    )
      return null;
    changes.push({ key: c.key, effect: c.effect as PermissionOverride });
  }
  return { user_id: v.user_id, revision: v.revision, changes };
}

/** UI projection only; live IAM/RLS remains authoritative for every operation. */
export function permissionOutcome(
  row: UserPermissionRow,
  effect: PermissionOverride,
) {
  const grant =
    effect === "allow" || (effect === "inherit" && row.role_sources.length > 0);
  if (!row.admitted) return "Product access inactive";
  if (!grant) return "Denied";
  if (!row.time_allowed) return "Outside allowed hours";
  return row.requires_mfa ? "Allowed with MFA" : "Allowed";
}
