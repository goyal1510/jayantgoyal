"use client";
import { useState } from "react";
import { Input } from "@jayantgoyal/web-ui/input";
import type { Profile } from "@/lib/types";

/** Responsive account picker shared by the desktop directory and compact phone select. */
export function UserDirectory({
  profiles,
  userId,
  currentUserId,
  disabled,
  onSelect,
}: {
  profiles: Profile[];
  userId: string;
  currentUserId: string;
  disabled: boolean;
  onSelect: (id: string) => void;
}) {
  const [search, setSearch] = useState("");
  return (
    <aside className="space-y-3 rounded-lg border p-3">
      <h2 className="font-semibold">Users</h2>
      <Input
        aria-label="Find users"
        placeholder="Find a user…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <select
        aria-label="Select user"
        className="h-10 w-full rounded-md border bg-background px-2 text-sm lg:hidden"
        value={userId}
        disabled={disabled}
        onChange={(e) => onSelect(e.target.value)}
      >
        {profiles
          .filter((p) =>
            (p.email + " " + p.first_name + " " + p.last_name)
              .toLowerCase()
              .includes(search.toLowerCase()),
          )
          .map((p) => (
            <option key={p.user_id} value={p.user_id}>
              {p.email}
            </option>
          ))}
      </select>
      <div className="hidden max-h-80 space-y-1 overflow-y-auto lg:block lg:max-h-[65vh]">
        {profiles
          .filter((p) =>
            (p.email + " " + p.first_name + " " + p.last_name)
              .toLowerCase()
              .includes(search.toLowerCase()),
          )
          .map((p) => (
            <button
              key={p.user_id}
              type="button"
              className={
                "w-full rounded-md p-3 text-left text-sm " +
                (p.user_id === userId ? "bg-accent" : "hover:bg-muted")
              }
              disabled={disabled}
              aria-pressed={p.user_id === userId}
              onClick={() => onSelect(p.user_id)}
            >
              <span className="block break-all font-medium">{p.email}</span>
              <span className="text-xs text-muted-foreground">
                {[p.first_name, p.last_name].filter(Boolean).join(" ")}
                {p.user_id === currentUserId ? " · You" : ""}
              </span>
            </button>
          ))}
      </div>
    </aside>
  );
}
