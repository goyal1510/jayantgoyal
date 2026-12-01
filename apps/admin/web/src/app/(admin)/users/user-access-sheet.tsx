"use client";

import { useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@jayantgoyal/web-ui/sheet";
import { SelectField } from "@jayantgoyal/web-ui/select-field";
import { Label } from "@jayantgoyal/web-ui/label";
import { Badge } from "@jayantgoyal/web-ui/badge";
import { ConfirmationDialog } from "@jayantgoyal/web-ui/confirmation-dialog";
import type { Profile } from "@/lib/types";
import {
  ACCESS_PRODUCTS,
  emptyProductAccess,
  type ManagedProduct,
} from "@/lib/user-access";

export function UserAccessSheet({
  profile,
  roles,
  currentUserId,
  canManageAccess,
  disabled,
  saving,
  onClose,
  onSave,
}: {
  profile: Profile;
  roles: { key: string; name: string; product_key: ManagedProduct }[];
  currentUserId: string;
  canManageAccess: boolean;
  disabled: boolean;
  saving: boolean;
  onClose: () => void;
  onSave: (product: ManagedProduct, role: string | null) => Promise<void>;
}) {
  const [pending, setPending] = useState<{
    product: ManagedProduct;
    role: string | null;
  } | null>(null);
  const isSelf = profile.user_id === currentUserId;
  const editable = canManageAccess && !isSelf && !disabled;
  const selectedRole = pending?.role
    ? roles.find((role) => role.key === pending.role)?.name
    : null;

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open && !saving) onClose();
      }}
    >
      <SheetContent
        className="w-full gap-0 overflow-hidden sm:max-w-lg"
        onEscapeKeyDown={(event) => {
          if (saving) event.preventDefault();
        }}
        onInteractOutside={(event) => {
          if (saving) event.preventDefault();
        }}
      >
        <SheetHeader className="h-[var(--application-header-height)] shrink-0 justify-center border-b px-5 py-0 pr-12">
          <SheetTitle>Manage Access</SheetTitle>
          <SheetDescription className="sr-only">
            Manage product access for {profile.email}
          </SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5">
          <div>
            <p className="break-all text-sm font-medium">{profile.email}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {isSelf
                ? "Another administrator must change your own access."
                : !canManageAccess
                  ? "Your role allows viewing access only."
                  : "Changes take effect immediately and are recorded in the access audit."}
            </p>
          </div>
          {profile.status !== "active" && (
            <p className="rounded-md border p-3 text-sm text-muted-foreground">
              This profile is {profile.status ?? "not initialized"}. Product
              access will not activate a suspended or deactivated account.
            </p>
          )}
          {(["admin", "studio"] as const).map((product) => {
            const definition = ACCESS_PRODUCTS[product];
            const choices = roles.filter(
              (role) => role.product_key === product,
            );
            const access =
              profile.product_access?.[product] ?? emptyProductAccess();
            const role = access.active
              ? access.roles.find((value) =>
                  choices.some((item) => item.key === value),
                )
              : undefined;
            const value =
              access.active && !role ? "unassigned-role" : (role ?? "none");
            return (
              <section key={product} className="space-y-3 border-b pb-6">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-semibold">{definition.label}</h2>
                  <Badge variant="secondary">{access.status}</Badge>
                </div>
                <p className="text-sm leading-6 text-muted-foreground">
                  {definition.description}
                </p>
                <div className="space-y-2">
                  <Label htmlFor={`access-${product}`}>
                    {definition.label} role
                  </Label>
                  <SelectField
                    searchable
                    id={`access-${product}`}
                    value={value}
                    disabled={!editable}
                    onValueChange={(next) => {
                      if (next !== value)
                        setPending({
                          product,
                          role: next === "none" ? null : next,
                        });
                    }}
                  >
                    {value === "unassigned-role" && (
                      <option value="unassigned-role" disabled>
                        Choose a supported role
                      </option>
                    )}
                    <option value="none">No access</option>
                    {choices.map((item) => (
                      <option key={item.key} value={item.key}>
                        {item.name}
                      </option>
                    ))}
                  </SelectField>
                </div>
              </section>
            );
          })}
          <section className="space-y-2">
            <h2 className="font-semibold">Portfolio</h2>
            <p className="text-sm leading-6 text-muted-foreground">
              Portfolio CMS permissions follow the Admin role: Viewer can read;
              Full access can edit and publish. The public Portfolio remains
              available to everyone. Custom Admin roles use their selected
              Portfolio permissions.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-semibold">Account Sign-In</h2>
            <Badge variant="secondary">
              {profile.auth_access ? "Enabled" : "Not assigned"}
            </Badge>
            <p className="text-sm leading-6 text-muted-foreground">
              Auth owns sign-in, recovery, and account security. Account
              lifecycle changes are separate from product access.
            </p>
          </section>
        </div>
        <ConfirmationDialog
          open={pending !== null}
          onOpenChange={(open) => {
            if (!open && !saving) setPending(null);
          }}
          title={
            pending?.role ? "Grant Product Access?" : "Revoke Product Access?"
          }
          description={
            pending
              ? `${pending.role ? `Assign ${selectedRole} in` : "Remove access to"} ${ACCESS_PRODUCTS[pending.product].label} for ${profile.email}. ${pending.role ? "This replaces the product’s existing roles." : "Existing content is retained."}`
              : ""
          }
          confirmLabel={pending?.role ? "Grant access" : "Revoke access"}
          destructive={!pending?.role}
          onConfirm={async () => {
            if (pending) await onSave(pending.product, pending.role);
          }}
        />
      </SheetContent>
    </Sheet>
  );
}
