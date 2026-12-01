"use client";
import { Combobox } from "@jayantgoyal/web-ui/combobox";
import type { Profile } from "@/lib/types";

/** One searchable account dropdown at every viewport size. */
export function UserSelector({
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
  return (
    <Combobox
      aria-label="Select user"
      placeholder="Select a user…"
      className="h-9 min-h-9 w-full max-w-md rounded-md"
      disabled={disabled || !profiles.length}
      value={userId}
      onValueChange={onSelect}
      options={profiles.map((profile) => ({
        value: profile.user_id,
        label:
          [
            [profile.first_name, profile.last_name].filter(Boolean).join(" "),
            profile.email,
          ]
            .filter(Boolean)
            .join(" · ") + (profile.user_id === currentUserId ? " · You" : ""),
      }))}
    />
  );
}
