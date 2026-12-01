"use client";
import { useState } from "react";
import { Input } from "@jayantgoyal/web-ui/input";
import { PermissionCell, PermissionLegend } from "./permission-cell";
import { Combobox } from "@jayantgoyal/web-ui/combobox";
import type { AccessCatalog } from "@/lib/access-control";
import { isProtectedCapability } from "@/lib/access-control";
import {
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
        <Combobox
          aria-label="Filter permissions by product"
          className="h-9 min-h-9 w-44 rounded-md"
          value={product}
          onValueChange={setProduct}
          options={[
            { value: "all", label: "All products" },
            ...products.map((p) => ({
              value: p,
              label: p[0]?.toUpperCase() + p.slice(1),
            })),
          ]}
        />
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
                  className="min-w-24 border-b px-3 py-2 text-center capitalize"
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
                    className="sticky left-0 z-10 border-b bg-background px-3 py-2 text-left align-middle"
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
                          className="border-b px-3 py-1 text-center text-muted-foreground"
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
                        className="border-b border-l px-2 py-1 text-center"
                      >
                        <PermissionCell
                          permission={permission.key}
                          row={row}
                          effect={effect}
                          roleAllowed={
                            selected?.includes(permission.key) ?? false
                          }
                          disabled={
                            disabled ||
                            (row
                              ? protectedPermission
                              : permission.key.startsWith("admin.access."))
                          }
                          onOverride={(effect) =>
                            onOverride?.(permission.key, effect)
                          }
                          onRoleChange={(allowed) =>
                            onRoleChange?.(permission.key, allowed)
                          }
                        />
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
      <PermissionLegend
        userMode={!!rows}
        restricted={
          rows?.some(
            (row) =>
              visible.some((cap) => cap.key === row.key) &&
              (!row.admitted || !row.time_allowed || row.requires_mfa),
          ) ?? false
        }
      />
    </div>
  );
}
