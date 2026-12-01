"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { toast } from "@jayantgoyal/web-ui/sonner";
import { Button } from "@jayantgoyal/web-ui/button";
import { CompactPageHeader } from "@jayantgoyal/web-ui/compact-page-header";
import { PendingIndicator } from "@jayantgoyal/web-ui/pending-indicator";
import { Input } from "@jayantgoyal/web-ui/input";
import type { Profile } from "@/lib/types";
import type { ManagedProduct } from "@/lib/user-access";
import { UsersTable } from "./users-table";
import { UserAccessSheet } from "./user-access-sheet";

export function UserManagement({
  currentUserId,
  canManageAccess,
}: {
  currentUserId: string;
  canManageAccess: boolean;
}) {
  const [profiles, setProfiles] = useState<Profile[]>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [roles, setRoles] = useState<
    { key: string; name: string; product_key: ManagedProduct }[]
  >([]);
  const pending = useRef(false);
  const controller = useRef<AbortController | null>(null);

  const fetchUsers = useCallback(async () => {
    controller.current?.abort();
    const request = new AbortController();
    controller.current = request;
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/users", {
        cache: "no-store",
        signal: request.signal,
      });
      const data = await response.json();
      if (!response.ok || !Array.isArray(data.profiles))
        throw new Error("Could not load accounts. Please retry.");
      if (!request.signal.aborted) {
        setProfiles(data.profiles);
        setRoles(data.role_options ?? []);
      }
    } catch {
      if (!request.signal.aborted)
        setError("Could not load accounts. Please retry.");
    } finally {
      if (!request.signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchUsers();
    return () => controller.current?.abort();
  }, [fetchUsers]);

  async function saveAccess(product: ManagedProduct, role: string | null) {
    const profile = profiles?.find((item) => item.user_id === selectedId);
    if (
      pending.current ||
      loading ||
      error ||
      !profile ||
      !canManageAccess ||
      profile.user_id === currentUserId
    )
      return;
    pending.current = true;
    setSaving(true);
    try {
      const response = await fetch("/api/users/access", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: profile.user_id,
          product,
          role,
          expected_revision: profile.product_access?.[product].revision ?? null,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save access.");
      toast.success(data.message);
      await fetchUsers();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not save access.",
      );
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  const query = search.trim().toLowerCase();
  const selected = profiles?.find((profile) => profile.user_id === selectedId);
  const visible = profiles?.filter((profile) =>
    `${profile.email} ${profile.first_name} ${profile.last_name}`
      .toLowerCase()
      .includes(query),
  );

  return (
    <div className="space-y-4">
      <CompactPageHeader
        title="Users"
        actions={
          <Button
            size="sm"
            variant="outline"
            disabled={loading || saving}
            onClick={() => void fetchUsers()}
          >
            <RefreshCw className="size-4" /> Refresh
          </Button>
        }
      />
      <Input
        aria-label="Search users"
        placeholder="Search by name or email"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        className="max-w-sm"
      />
      {error && (
        <p role="alert" className="text-sm text-muted-foreground">
          {error} Use Refresh to retry; access controls are disabled until the
          directory reloads.
        </p>
      )}
      {!profiles && loading ? (
        <PendingIndicator label="Loading users" className="min-h-32" />
      ) : (
        <UsersTable
          profiles={visible ?? []}
          currentUserId={currentUserId}
          onSelect={setSelectedId}
        />
      )}
      {selected && (
        <UserAccessSheet
          profile={selected}
          roles={roles}
          currentUserId={currentUserId}
          canManageAccess={canManageAccess}
          disabled={loading || saving || !!error}
          saving={saving}
          onClose={() => {
            if (!saving) setSelectedId(undefined);
          }}
          onSave={saveAccess}
        />
      )}
    </div>
  );
}
