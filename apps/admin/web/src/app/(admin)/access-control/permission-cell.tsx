"use client";
import { Check, LockKeyhole, RotateCcw, X } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@jayantgoyal/web-ui/tooltip";
import {
  permissionOutcome,
  type PermissionOverride,
  type UserPermissionRow,
} from "@/lib/user-permissions";

function stateClass(allowed: boolean, override: boolean) {
  if (override)
    return allowed
      ? "border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-emerald-950"
      : "border-rose-600 bg-rose-600 text-white dark:border-rose-500 dark:bg-rose-500 dark:text-rose-950";
  return allowed
    ? "border-emerald-500/60 bg-emerald-500/5 text-emerald-700 dark:text-emerald-400"
    : "border-border bg-muted/30 text-muted-foreground";
}

/** Toggle configured permission while preserving role defaults and explicit user exceptions. */
export function PermissionCell({
  permission,
  row,
  effect,
  roleAllowed,
  disabled,
  onOverride,
  onRoleChange,
}: {
  permission: string;
  row?: UserPermissionRow;
  effect: PermissionOverride;
  roleAllowed: boolean;
  disabled: boolean;
  onOverride?: (effect: PermissionOverride) => void;
  onRoleChange?: (allowed: boolean) => void;
}) {
  const override = !!row && effect !== "inherit";
  const allowed = row
    ? effect === "allow" ||
      (effect === "inherit" && row.role_sources.length > 0)
    : roleAllowed;
  const outcome = row
    ? permissionOutcome(row, effect)
    : allowed
      ? "Allowed by this role"
      : "Not granted by this role";
  const source = row
    ? override
      ? "User override"
      : row.role_sources.length
        ? "Inherited from " + row.role_sources.join(", ")
        : "No role grant"
    : "Role permission";
  const restricted =
    !!row &&
    allowed &&
    (!row.admitted || !row.time_allowed || row.requires_mfa);
  const Icon = allowed ? Check : X;
  const description =
    permission +
    ": " +
    (allowed ? "allowed" : "denied") +
    ". " +
    source +
    ". " +
    outcome +
    (disabled
      ? ". Read-only."
      : ". Click to " + (allowed ? "deny" : "allow") + ".");
  return (
    <div className="relative mx-auto flex h-9 w-20 items-center justify-center">
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            role="checkbox"
            aria-checked={allowed}
            aria-label={description}
            title={description}
            disabled={disabled}
            className={
              "flex size-8 items-center justify-center rounded-md border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed " +
              stateClass(allowed, override)
            }
            onClick={() =>
              row
                ? onOverride?.(allowed ? "deny" : "allow")
                : onRoleChange?.(!allowed)
            }
          >
            <Icon aria-hidden="true" className="size-4" strokeWidth={2.5} />
            {restricted && (
              <LockKeyhole
                aria-hidden="true"
                className="absolute left-4 top-0 size-3 rounded-sm bg-background text-amber-600 dark:text-amber-400"
              />
            )}
          </button>
        </TooltipTrigger>
        <TooltipContent className="max-w-72" side="top">
          {description}
        </TooltipContent>
      </Tooltip>
      {override && (
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              aria-label={"Reset " + permission + " to role default"}
              disabled={disabled}
              onClick={() => onOverride?.("inherit")}
              className="absolute -right-1 flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
            >
              <RotateCcw aria-hidden="true" className="size-3.5" />
            </button>
          </TooltipTrigger>
          <TooltipContent>Reset to role default</TooltipContent>
        </Tooltip>
      )}
    </div>
  );
}

/** Explain colors and outline/filled shapes once instead of repeating labels in every cell. */
export function PermissionLegend({
  userMode,
  restricted,
}: {
  userMode: boolean;
  restricted: boolean;
}) {
  const items = userMode
    ? [
        { allowed: true, override: false, label: "Inherited allow" },
        { allowed: false, override: false, label: "Inherited deny" },
        { allowed: true, override: true, label: "Override allow" },
        { allowed: false, override: true, label: "Override deny" },
      ]
    : [
        { allowed: true, override: false, label: "Allowed" },
        { allowed: false, override: false, label: "Not allowed" },
      ];
  return (
    <div
      className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground"
      aria-label="Permission legend"
    >
      {items.map((item) => {
        const Icon = item.allowed ? Check : X;
        return (
          <span key={item.label} className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className={
                "inline-flex size-5 items-center justify-center rounded border " +
                stateClass(item.allowed, item.override)
              }
            >
              <Icon className="size-3" />
            </span>
            {item.label}
          </span>
        );
      })}
      {userMode && (
        <span className="inline-flex items-center gap-1.5">
          <RotateCcw aria-hidden="true" className="size-3.5" />
          Reset to role
        </span>
      )}
      {restricted && (
        <span className="inline-flex items-center gap-1.5">
          <LockKeyhole
            aria-hidden="true"
            className="size-3.5 text-amber-600 dark:text-amber-400"
          />
          Additional restriction
        </span>
      )}
    </div>
  );
}
