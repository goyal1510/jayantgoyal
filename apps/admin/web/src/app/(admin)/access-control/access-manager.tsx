"use client";
import { useEffect, useRef, useState } from "react";
import { Button } from "@jayantgoyal/web-ui/button";
import { Badge } from "@jayantgoyal/web-ui/badge";
import { CompactPageHeader } from "@jayantgoyal/web-ui/compact-page-header";
import { ConfirmationDialog } from "@jayantgoyal/web-ui/confirmation-dialog";
import { PendingIndicator } from "@jayantgoyal/web-ui/pending-indicator";
import { toast } from "@jayantgoyal/web-ui/sonner";
import type {
  AccessCatalog,
  AccessChange,
  AccessRule,
} from "@/lib/access-control";
import { RoleWorkspace } from "./role-workspace";
import { UserWorkspace } from "./user-workspace";
import { RuleEditor } from "./rule-editor";

export function AccessManager({
  canManage,
  currentUserId,
}: {
  canManage: boolean;
  currentUserId: string;
}) {
  const [catalog, setCatalog] = useState<AccessCatalog | null>(null);
  const [tab, setTab] = useState<"users" | "roles" | "rules" | "audit">(
    "users",
  );
  const [userDirty, setUserDirty] = useState(false);
  const [rule, setRule] = useState<AccessRule | null | undefined>();
  const [pending, setPending] = useState<AccessChange | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const inFlight = useRef(false);
  const abort = useRef<AbortController | null>(null);
  async function load() {
    abort.current?.abort();
    const request = new AbortController();
    abort.current = request;
    setLoading(true);
    try {
      const response = await fetch("/api/access-control", {
        cache: "no-store",
        signal: request.signal,
      });
      const data = await response.json();
      if (!response.ok) throw new Error("Could not load access control.");
      if (!request.signal.aborted) {
        setCatalog(data);
        setError("");
      }
    } catch {
      if (!request.signal.aborted)
        setError("Could not load access control. Use Refresh to retry.");
    } finally {
      if (!request.signal.aborted) setLoading(false);
    }
  }
  useEffect(() => {
    void load();
    return () => abort.current?.abort();
  }, []);
  async function save() {
    if (!pending || inFlight.current || loading || error || !canManage) return;
    inFlight.current = true;
    setBusy(true);
    try {
      const response = await fetch("/api/access-control", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pending),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || "Could not save access control.");
      toast.success(data.message);
      setPending(null);
      setRule(undefined);
      await load();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not save access control.",
      );
    } finally {
      setBusy(false);
      inFlight.current = false;
    }
  }
  const disabled = busy || loading || !!error || !canManage;
  return (
    <div className="space-y-5">
      <CompactPageHeader
        title="Access Control"
        actions={
          <Button
            variant="outline"
            size="sm"
            disabled={busy || loading || userDirty}
            onClick={() => void load()}
          >
            Refresh
          </Button>
        }
      />
      <p className="max-w-3xl text-sm leading-6 text-muted-foreground">
        Choose a user to manage individual access, or a role to set shared
        permissions.
      </p>
      {!canManage && (
        <p className="rounded-md border p-3 text-sm">
          Your role allows viewing access control only.
        </p>
      )}
      <div className="flex flex-wrap gap-2" aria-label="Access control views">
        {(
          [
            ["users", "Users"],
            ["roles", "Roles"],
            ["rules", "Attribute Rules"],
            ["audit", "Audit"],
          ] as const
        ).map(([value, label]) => (
          <Button
            key={value}
            variant={tab === value ? "default" : "outline"}
            aria-pressed={tab === value}
            disabled={busy || userDirty}
            onClick={() => {
              setTab(value);
              setRule(undefined);
            }}
          >
            {label}
          </Button>
        ))}
      </div>
      {error && (
        <p role="alert" className="rounded-md border p-3 text-sm">
          {error} Changes are disabled until the catalog reloads.
        </p>
      )}
      {!catalog && loading && (
        <PendingIndicator label="Loading access control" className="min-h-32" />
      )}
      {catalog && tab === "users" && (
        <UserWorkspace
          catalog={catalog}
          canManage={canManage}
          currentUserId={currentUserId}
          onDirty={setUserDirty}
        />
      )}
      {catalog && tab === "roles" && (
        <RoleWorkspace
          catalog={catalog}
          disabled={disabled}
          onSave={setPending}
          onDirty={setUserDirty}
        />
      )}
      {catalog && tab === "rules" && (
        <>
          <section className="space-y-2 rounded-lg border p-4">
            <h2 className="font-semibold">Always-Enforced Boundaries</h2>
            <p className="text-sm leading-6 text-muted-foreground">
              Active profile and product membership, membership and role expiry,
              resource ownership, board membership, and required Admin MFA
              continue to apply. These boundaries cannot be disabled here.
              Recovery permissions and system roles are protected.
            </p>
          </section>
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-semibold">Attribute Rules</h2>
            <Button disabled={disabled} onClick={() => setRule(null)}>
              Create rule
            </Button>
          </div>
          {rule !== undefined && (
            <RuleEditor
              key={rule?.id ?? "new"}
              rule={rule}
              capabilities={catalog.capabilities}
              disabled={disabled}
              onSave={setPending}
              onCancel={() => setRule(undefined)}
            />
          )}
          {!catalog.rules.length && (
            <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
              No additional attribute rules. Existing ownership and membership
              checks remain enforced.
            </p>
          )}
          <div className="grid gap-3 md:grid-cols-2">
            {catalog.rules.map((item) => (
              <section
                key={item.id}
                className="space-y-3 rounded-lg border p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-medium">{item.name}</h3>
                  <Badge variant={item.enabled ? "default" : "secondary"}>
                    {item.enabled ? "Enabled" : "Disabled"}
                  </Badge>
                </div>
                <p className="break-all text-xs text-muted-foreground">
                  {item.capability_key}
                </p>
                <p className="text-sm">
                  {item.condition === "require_mfa"
                    ? "Verified MFA session required"
                    : item.start_hour + ":00–" + item.end_hour + ":00 UTC"}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy || loading || userDirty}
                    onClick={() => setRule(item)}
                  >
                    {canManage ? "Edit rule" : "View rule"}
                  </Button>
                  {canManage && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={disabled}
                        onClick={() =>
                          setPending({
                            kind: "rule",
                            action: "save",
                            id: item.id,
                            name: item.name,
                            capability: item.capability_key,
                            condition: item.condition,
                            start: item.start_hour,
                            end: item.end_hour,
                            enabled: !item.enabled,
                            revision: item.revision,
                          })
                        }
                      >
                        {item.enabled ? "Disable" : "Enable"}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={disabled}
                        onClick={() =>
                          setPending({
                            kind: "rule",
                            action: "delete",
                            key: item.id,
                            revision: item.revision,
                          })
                        }
                      >
                        Delete
                      </Button>
                    </>
                  )}
                </div>
              </section>
            ))}
          </div>
        </>
      )}
      {catalog && tab === "audit" && (
        <section className="space-y-3">
          <h2 className="font-semibold">Recent Access Events</h2>
          <p className="text-sm text-muted-foreground">
            Latest 50 committed events, including account role assignments.
          </p>
          {!catalog.audit.length && (
            <p className="text-sm">No access events yet.</p>
          )}
          <div className="divide-y rounded-lg border">
            {catalog.audit.map((event) => (
              <article key={event.id} className="space-y-1 p-4 text-sm">
                <p className="break-all font-medium">
                  {event.action.replaceAll("_", " ")} · {event.subject_key}
                </p>
                <p className="break-all text-xs text-muted-foreground">
                  Actor: {event.actor_user_id ?? "System"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {new Date(event.occurred_at).toLocaleString()}
                </p>
              </article>
            ))}
          </div>
        </section>
      )}
      <ConfirmationDialog
        open={!!pending}
        onOpenChange={(open) => {
          if (!open && !busy) setPending(null);
        }}
        title={
          pending?.action === "delete"
            ? "Delete Access Configuration?"
            : "Apply Access Configuration?"
        }
        description={
          pending?.kind === "role"
            ? "Role changes immediately affect every account assigned this role. System roles and your own assigned roles are protected."
            : "This changes the selected permission for all assigned users. Every enabled rule must pass. Existing content is retained."
        }
        confirmLabel={pending?.action === "delete" ? "Delete" : "Apply change"}
        destructive={pending?.action === "delete"}
        onConfirm={save}
      />
    </div>
  );
}
