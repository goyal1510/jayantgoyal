"use client";
import { useState } from "react";
import { Input } from "@jayantgoyal/web-ui/input";
import { Badge } from "@jayantgoyal/web-ui/badge";
import type { AccessCatalog } from "@/lib/access-control";
import { isProtectedCapability } from "@/lib/access-control";
import {
  permissionOutcome,
  type PermissionOverride,
  type UserPermissionRow,
} from "@/lib/user-permissions";
type Capability = AccessCatalog["capabilities"][number];

/** Resource-by-action matrix shared by roles and users, with explicit inheritance controls. */
export function PermissionMatrix({
  capabilities,
  selected,
  onRoleChange,
  rows,
  draft,
  onOverride,
  disabled,
  defaultProduct = "all",
}: {
  capabilities: Capability[];
  selected?: string[];
  onRoleChange?: (key: string, allowed: boolean) => void;
  rows?: UserPermissionRow[];
  draft?: Record<string, PermissionOverride>;
  onOverride?: (key: string, effect: PermissionOverride) => void;
  disabled: boolean;
  defaultProduct?: string;
}) {
  const [search, setSearch] = useState("");
  const [product, setProduct] = useState(defaultProduct);
  const visible = capabilities.filter(
    (c) =>
      (product === "all" || c.product_key === product) &&
      [c.key, c.description].some((v) =>
        v.toLowerCase().includes(search.toLowerCase()),
      ),
  );
  const actions = [...new Set(visible.map((c) => c.action))].sort(
    (a, b) =>
      ["read", "create", "update", "delete", "enter", "manage"].indexOf(a) -
      ["read", "create", "update", "delete", "enter", "manage"].indexOf(b),
  );
  const resources = [
    ...new Set(visible.map((c) => c.product_key + "." + c.resource)),
  ];
  const products = [...new Set(capabilities.map((c) => c.product_key))];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        <Input
          className="min-w-40 flex-1"
          aria-label="Search permissions"
          placeholder="Find a feature or permission…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          aria-label="Filter permissions by product"
          className="h-10 rounded-md border bg-background px-3 text-sm"
          value={product}
          onChange={(e) => setProduct(e.target.value)}
        >
          <option value="all">All products</option>
          {products.map((p) => (
            <option key={p} value={p}>
              {p[0]?.toUpperCase() + p.slice(1)}
            </option>
          ))}
        </select>
      </div>
      <div className="max-h-[65vh] overflow-auto rounded-lg border">
        <table className="w-full border-separate border-spacing-0 text-sm">
          <caption className="sr-only">
            {rows
              ? "Individual user permissions, grouped by feature and action"
              : "Role permissions, grouped by feature and action"}
          </caption>
          <thead className="sticky top-0 z-20 bg-background">
            <tr>
              <th
                scope="col"
                className="sticky left-0 z-30 min-w-40 border-b bg-background p-3 text-left"
              >
                Feature
              </th>
              {actions.map((action) => (
                <th
                  scope="col"
                  key={action}
                  className="min-w-40 border-b p-3 text-center capitalize"
                >
                  {action}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {resources.map((resource) => {
              const group = visible.filter(
                (c) => c.product_key + "." + c.resource === resource,
              );
              const first = group[0]!;
              return (
                <tr key={resource}>
                  <th
                    scope="row"
                    className="sticky left-0 z-10 border-b bg-background p-3 text-left align-top"
                  >
                    <span className="block text-xs font-normal capitalize text-muted-foreground">
                      {first.product_key}
                    </span>
                    <span className="capitalize">
                      {first.resource.replaceAll("_", " ")}
                    </span>
                  </th>
                  {actions.map((action) => {
                    const permission = group.find((c) => c.action === action);
                    if (!permission)
                      return (
                        <td
                          key={action}
                          className="border-b p-3 text-center text-muted-foreground"
                        >
                          —
                        </td>
                      );
                    const row = rows?.find((r) => r.key === permission.key);
                    const effect =
                      draft?.[permission.key] ?? row?.override ?? "inherit";
                    const protectedPermission = isProtectedCapability(
                      permission.key,
                    );
                    return (
                      <td
                        key={action}
                        className="border-b border-l p-3 align-top text-center"
                      >
                        {row ? (
                          <div className="space-y-2">
                            <select
                              aria-label={permission.key + " override"}
                              className="h-9 w-full rounded-md border bg-background px-2 text-sm"
                              disabled={disabled || protectedPermission}
                              value={effect}
                              onChange={(e) =>
                                onOverride?.(
                                  permission.key,
                                  e.target.value as PermissionOverride,
                                )
                              }
                            >
                              <option value="inherit">Use role default</option>
                              <option value="allow">Allow</option>
                              <option value="deny">Deny</option>
                            </select>
                            <Badge
                              variant={
                                permissionOutcome(row, effect).startsWith(
                                  "Allowed",
                                )
                                  ? "success"
                                  : "secondary"
                              }
                              className="text-xs"
                            >
                              {permissionOutcome(row, effect)}
                            </Badge>
                            <span
                              className="block text-xs text-muted-foreground"
                              title={row.role_sources.join(", ")}
                            >
                              {protectedPermission
                                ? "Protected permission"
                                : effect !== "inherit"
                                  ? "User override"
                                  : row.role_sources.length
                                    ? "Inherited from role"
                                    : "No role grant"}
                            </span>
                          </div>
                        ) : (
                          <label className="inline-flex min-h-10 items-center gap-2">
                            <input
                              type="checkbox"
                              aria-label={permission.key}
                              checked={
                                selected?.includes(permission.key) ?? false
                              }
                              disabled={
                                disabled ||
                                permission.key.startsWith("admin.access.")
                              }
                              onChange={(e) =>
                                onRoleChange?.(permission.key, e.target.checked)
                              }
                            />
                            <span className="text-xs">
                              {selected?.includes(permission.key)
                                ? "Allowed"
                                : "Not allowed"}
                            </span>
                          </label>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
        {!visible.length && (
          <p className="p-8 text-center text-muted-foreground">
            No matching permissions.
          </p>
        )}
      </div>
      {rows && (
        <p className="text-xs leading-5 text-muted-foreground">
          User overrides take precedence over roles. Product membership,
          ownership and attribute rules still apply. “Allowed with MFA” requires
          the user’s verified MFA session.
        </p>
      )}
    </div>
  );
}
