"use client";
import { useEffect, useRef, useState } from "react";
import { Button } from "@jayantgoyal/web-ui/button";
import { UserDirectory } from "./user-directory";
import { Badge } from "@jayantgoyal/web-ui/badge";
import { PermissionReview } from "./permission-review";
import { toast } from "@jayantgoyal/web-ui/sonner";
import { UserAccessSheet } from "../users/user-access-sheet";
import { PermissionMatrix } from "./permission-matrix";
import type { Profile } from "@/lib/types";
import type { ManagedProduct } from "@/lib/user-access";
import type { AccessCatalog } from "@/lib/access-control";
import type {
  PermissionOverride,
  UserPermissionSnapshot,
} from "@/lib/user-permissions";

export function UserWorkspace({
  catalog,
  canManage,
  currentUserId,
  onDirty,
}: {
  catalog: AccessCatalog;
  canManage: boolean;
  currentUserId: string;
  onDirty: (dirty: boolean) => void;
}) {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [userId, setUserId] = useState("");
  const [snapshot, setSnapshot] = useState<UserPermissionSnapshot | null>(null);
  const [draft, setDraft] = useState<Record<string, PermissionOverride>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [review, setReview] = useState(false);
  const [rolesOpen, setRolesOpen] = useState(false);
  const request = useRef<AbortController | null>(null);
  const writing = useRef(false);
  const changes = Object.entries(draft).map(([key, effect]) => ({
    key,
    effect,
  }));
  const dirty = changes.length > 0;
  const profile = profiles.find((p) => p.user_id === userId);
  const self = userId === currentUserId;
  useEffect(() => {
    onDirty(dirty);
    return () => onDirty(false);
  }, [dirty, onDirty]);
  async function directory(signal?: AbortSignal) {
    const response = await fetch("/api/users", { cache: "no-store", signal });
    const data = await response.json();
    if (!response.ok || !Array.isArray(data.profiles))
      throw new Error("Could not load users.");
    return data.profiles as Profile[];
  }
  useEffect(() => {
    const abort = new AbortController();
    directory(abort.signal)
      .then((items) => {
        if (!abort.signal.aborted) {
          setProfiles(items);
          const requested = new URLSearchParams(window.location.search).get(
            "user",
          );
          setUserId((previous) =>
            items.some((p) => p.user_id === previous)
              ? previous
              : (items.find((p) => p.user_id === requested)?.user_id ??
                items.find((p) => p.user_id !== currentUserId)?.user_id ??
                items[0]?.user_id ??
                ""),
          );
          if (!items.length) {
            setLoading(false);
            setError("No users are available.");
          }
        }
      })
      .catch(() => {
        if (!abort.signal.aborted) {
          setError("Could not load users. Refresh the page to retry.");
          setLoading(false);
        }
      });
    return () => abort.abort();
  }, [currentUserId, catalog]);
  async function load(id: string) {
    request.current?.abort();
    const abort = new AbortController();
    request.current = abort;
    setLoading(true);
    setError("");
    setSnapshot(null);
    try {
      const response = await fetch(
        "/api/access-control/users?user=" + encodeURIComponent(id),
        { cache: "no-store", signal: abort.signal },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      if (!abort.signal.aborted) {
        setSnapshot(data);
        setDraft({});
      }
    } catch {
      if (!abort.signal.aborted)
        setError("Could not load permissions. Use Reload to retry.");
    } finally {
      if (!abort.signal.aborted) setLoading(false);
    }
  }
  useEffect(() => {
    if (userId) void load(userId);
    return () => request.current?.abort();
  }, [userId, catalog]);
  function change(key: string, effect: PermissionOverride) {
    setDraft((previous) => {
      const next = { ...previous };
      if (
        effect ===
        (snapshot?.rows.find((r) => r.key === key)?.override ?? "inherit")
      )
        delete next[key];
      else next[key] = effect;
      return next;
    });
  }
  async function save() {
    if (writing.current || !snapshot || !dirty || self || !canManage) return;
    writing.current = true;
    setBusy(true);
    try {
      const response = await fetch("/api/access-control/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: userId,
          revision: snapshot.revision,
          changes,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setSnapshot(data);
      setDraft({});
      toast.success(data.message);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Permissions could not be saved.",
      );
    } finally {
      setBusy(false);
      writing.current = false;
    }
  }
  async function saveRole(product: ManagedProduct, role: string | null) {
    if (!profile || writing.current) return;
    writing.current = true;
    setBusy(true);
    try {
      const response = await fetch("/api/users/access", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: userId,
          product,
          role,
          expected_revision: profile.product_access?.[product].revision ?? null,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      const items = await directory();
      setProfiles(items);
      await load(userId);
      toast.success(data.message);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Role could not be saved.",
      );
    } finally {
      setBusy(false);
      writing.current = false;
    }
  }
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[240px_minmax(0,1fr)]">
      <UserDirectory
        profiles={profiles}
        userId={userId}
        currentUserId={currentUserId}
        disabled={busy || dirty}
        onSelect={setUserId}
      />
      <section className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="break-all text-lg font-semibold">
              {profile?.email ?? "Select a User"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage inherited role access and individual exceptions together.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              disabled={!profile || busy || dirty}
              onClick={() => setRolesOpen(true)}
            >
              Manage roles
            </Button>
            <Button
              variant="outline"
              disabled={
                busy ||
                loading ||
                !canManage ||
                self ||
                !snapshot?.rows.some((r) => r.override)
              }
              onClick={() =>
                setDraft(
                  Object.fromEntries(
                    (snapshot?.rows ?? [])
                      .filter((r) => r.override)
                      .map((r) => [r.key, "inherit" as const]),
                  ),
                )
              }
            >
              Reset overrides
            </Button>
            <Button
              variant="outline"
              disabled={!userId || busy || loading || dirty}
              onClick={() => void load(userId)}
            >
              Reload
            </Button>
          </div>
        </div>
        {profile && (
          <div className="flex flex-wrap gap-2">
            {(["admin", "studio"] as const).map((product) => (
              <Badge key={product} variant="secondary">
                {product === "admin" ? "Admin" : "Studio"}:{" "}
                {profile.product_access?.[product].active
                  ? profile.product_access[product].roles
                      .map(
                        (key) =>
                          catalog.roles.find((role) => role.key === key)
                            ?.name ?? key,
                      )
                      .join(", ") || "No role"
                  : "No product access"}
              </Badge>
            ))}
          </div>
        )}
        {self && (
          <p className="rounded-md border p-3 text-sm">
            Another administrator must change your own access.
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-md border p-3 text-sm">
            {error}
          </p>
        )}
        {loading && (
          <p role="status" className="p-5 text-sm text-muted-foreground">
            Loading user permissions…
          </p>
        )}
        {snapshot && (
          <PermissionMatrix
            capabilities={catalog.capabilities}
            defaultProduct={
              profile?.product_access?.studio.active
                ? "studio"
                : profile?.product_access?.admin.active
                  ? "admin"
                  : "all"
            }
            rows={snapshot.rows}
            draft={draft}
            onOverride={change}
            disabled={busy || loading || !canManage || self}
          />
        )}
        {dirty && (
          <div className="sticky bottom-3 z-30 flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-background p-4 shadow-lg">
            <span className="text-sm">
              {changes.length} unsaved permission changes
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => setDraft({})}
              >
                Discard
              </Button>
              <Button disabled={busy} onClick={() => setReview(true)}>
                Review changes
              </Button>
            </div>
            <p className="w-full text-xs text-muted-foreground">
              Save or discard before switching users or views.
            </p>
          </div>
        )}
        <PermissionReview
          open={review}
          onOpenChange={(value) => {
            if (!busy) setReview(value);
          }}
          email={profile?.email ?? "this user"}
          busy={busy}
          changes={changes}
          rows={snapshot?.rows ?? []}
          onSave={save}
        />
        {profile && rolesOpen && (
          <UserAccessSheet
            profile={profile}
            roles={catalog.roles.map((r) => ({
              key: r.key,
              name: r.name,
              product_key: r.product_key,
            }))}
            currentUserId={currentUserId}
            canManageAccess={canManage}
            disabled={busy}
            saving={busy}
            onClose={() => {
              if (!busy) setRolesOpen(false);
            }}
            onSave={saveRole}
          />
        )}
      </section>
    </div>
  );
}
