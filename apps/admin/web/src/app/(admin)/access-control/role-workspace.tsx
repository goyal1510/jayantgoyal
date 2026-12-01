"use client";
import { useEffect, useState } from "react";
import { Button } from "@jayantgoyal/web-ui/button";
import { RoleEditor } from "./role-editor";
import type {
  AccessCatalog,
  AccessChange,
  AccessRole,
} from "@/lib/access-control";
export function RoleWorkspace({
  catalog,
  disabled,
  onSave,
  onDirty,
}: {
  catalog: AccessCatalog;
  disabled: boolean;
  onSave: (change: AccessChange) => void;
  onDirty: (dirty: boolean) => void;
}) {
  const [key, setKey] = useState(catalog.roles[0]?.key ?? "");
  const [creating, setCreating] = useState(false);
  const [clone, setClone] = useState<AccessRole | null>(null);
  const [dirty, setDirty] = useState(false);
  const [reset, setReset] = useState(0);
  useEffect(() => {
    onDirty(dirty);
    return () => onDirty(false);
  }, [dirty, onDirty]);
  useEffect(() => {
    setCreating(false);
    setClone(null);
    setDirty(false);
  }, [catalog]);
  const role =
    catalog.roles.find((r) => r.key === key) ?? catalog.roles[0] ?? null;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <label className="flex min-w-52 flex-1 flex-col gap-2 text-sm font-medium">
          Role
          <select
            className="h-10 rounded-md border bg-background px-3 font-normal"
            value={role?.key ?? ""}
            disabled={dirty}
            onChange={(e) => {
              setKey(e.target.value);
              setCreating(false);
              setClone(null);
            }}
          >
            {catalog.roles.map((r) => (
              <option key={r.key} value={r.key}>
                {r.name} · {r.product_key}
                {r.is_system ? " · System" : ""}
              </option>
            ))}
          </select>
        </label>
        <Button
          variant="outline"
          disabled={disabled || dirty}
          onClick={() => {
            setClone(null);
            setCreating(true);
          }}
        >
          Create role
        </Button>
        {role && (
          <Button
            variant="outline"
            disabled={disabled || dirty}
            onClick={() => {
              setClone(role);
              setCreating(true);
            }}
          >
            Duplicate role
          </Button>
        )}
      </div>
      <RoleEditor
        key={
          (creating ? "new:" + clone?.key : role?.key) +
          ":" +
          role?.revision +
          ":" +
          reset
        }
        role={creating ? null : role}
        initialRole={clone}
        capabilities={catalog.capabilities}
        disabled={disabled}
        onSave={(change) => {
          if (change.kind === "role") setKey(change.key);
          onSave(change);
        }}
        onDirty={setDirty}
        onCancel={() => {
          setCreating(false);
          setClone(null);
          setDirty(false);
          setReset((value) => value + 1);
        }}
      />
      {!creating && role && !role.is_system && (
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            disabled={disabled || dirty || role.assigned_count > 0}
            onClick={() =>
              onSave({
                kind: "role",
                action: "delete",
                key: role.key,
                revision: role.revision,
              })
            }
          >
            Delete role
          </Button>
          <span className="text-xs text-muted-foreground">
            {role.assigned_count} assignments. Remove assignments before
            deleting.
          </span>
        </div>
      )}
      {dirty && (
        <p className="text-sm text-muted-foreground">
          Review and save, or close the editor to discard changes before
          switching roles or views.
        </p>
      )}
    </div>
  );
}
