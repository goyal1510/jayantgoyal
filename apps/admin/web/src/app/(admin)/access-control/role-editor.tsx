"use client";
import { useState } from "react";
import { PermissionMatrix } from "./permission-matrix";
import { Button } from "@jayantgoyal/web-ui/button";
import { Input } from "@jayantgoyal/web-ui/input";
import { Textarea } from "@jayantgoyal/web-ui/textarea";
import { SelectField } from "@jayantgoyal/web-ui/select-field";
import { Label } from "@jayantgoyal/web-ui/label";
import type {
  AccessCatalog,
  AccessChange,
  AccessRole,
} from "@/lib/access-control";

export function RoleEditor({
  role,
  initialRole,
  capabilities,
  disabled,
  onSave,
  onCancel,
  onDirty,
}: {
  role: AccessRole | null;
  initialRole?: AccessRole | null;
  capabilities: AccessCatalog["capabilities"];
  disabled: boolean;
  onSave: (value: AccessChange) => void;
  onCancel: () => void;
  onDirty?: (dirty: boolean) => void;
}) {
  const [product, setProduct] = useState(
    role?.product_key ?? initialRole?.product_key ?? "studio",
  );
  const [selected, setSelected] = useState(
    role?.capabilities ??
      initialRole?.capabilities.filter(
        (key) => !key.startsWith("admin.access."),
      ) ??
      [],
  );
  const readOnly = disabled || !!role?.is_system;
  const visible = capabilities.filter(
    (c) =>
      c.product_key === product ||
      (product === "admin" && c.product_key === "portfolio"),
  );
  return (
    <form
      className="space-y-4"
      onInput={(event) => {
        const name = (event.target as HTMLInputElement).name;
        if (["name", "description", "slug"].includes(name)) onDirty?.(true);
      }}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        onSave({
          kind: "role",
          action: "save",
          key: role?.key ?? product + "." + String(data.get("slug")),
          name: String(data.get("name")),
          description: String(data.get("description")),
          product,
          capabilities: selected,
          revision: role?.revision ?? null,
        });
      }}
    >
      <div className="flex items-start justify-between gap-4">
        <h2 className="text-lg font-semibold">
          {role ? "Role Permissions" : "New Role"}
        </h2>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          Close
        </Button>
      </div>
      {role?.is_system && (
        <p className="text-sm text-muted-foreground">
          System roles are protected. Create a custom role to choose different
          permissions.
        </p>
      )}
      <details
        key={role?.key ?? "new"}
        open={!role}
        className="rounded-md border px-3 py-2"
      >
        <summary className="cursor-pointer text-sm text-muted-foreground">
          Role settings
        </summary>
        <fieldset disabled={readOnly} className="mt-3 space-y-3">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="role-product">Product</Label>
              <SelectField
                searchable
                id="role-product"
                value={product}
                disabled={!!role}
                onValueChange={(value) => {
                  setProduct(value as "admin" | "studio");
                  setSelected([]);
                  onDirty?.(true);
                }}
              >
                <option value="studio">Studio</option>
                <option value="admin">Admin</option>
              </SelectField>
            </div>
            <div className="space-y-2">
              <Label htmlFor="role-slug">Role key</Label>
              <Input
                id="role-slug"
                name="slug"
                placeholder="files_reader"
                defaultValue={
                  role?.key.split(".")[1] ??
                  (initialRole ? initialRole.key.split(".")[1] + "_copy" : "")
                }
                required
                pattern="[a-z][a-z0-9_]{0,63}"
                disabled={!!role}
              />
              <p className="text-xs text-muted-foreground">
                {role?.key ?? product + ".your_key"}
              </p>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="role-name">Name</Label>
            <Input
              id="role-name"
              name="name"
              defaultValue={
                role?.name ?? (initialRole ? initialRole.name + " copy" : "")
              }
              maxLength={100}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="role-description">Description</Label>
            <Textarea
              id="role-description"
              name="description"
              defaultValue={role?.description ?? initialRole?.description ?? ""}
              maxLength={500}
            />
          </div>
        </fieldset>
      </details>
      <div className="space-y-3">
        {!role && <h3 className="font-medium">Permissions</h3>}
        <PermissionMatrix
          capabilities={visible}
          selected={selected}
          onRoleChange={(key, allowed) => {
            onDirty?.(true);
            setSelected((values) =>
              allowed ? [...values, key] : values.filter((v) => v !== key),
            );
          }}
          disabled={readOnly}
        />
      </div>
      {!role?.is_system && (
        <Button type="submit" disabled={readOnly}>
          Review and save
        </Button>
      )}
    </form>
  );
}
