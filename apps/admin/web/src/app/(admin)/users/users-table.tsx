"use client";
import Link from "next/link";

import { Badge } from "@jayantgoyal/web-ui/badge";
import { Button } from "@jayantgoyal/web-ui/button";
import type { Profile } from "@/lib/types";

export function UsersTable({
  profiles,
  currentUserId,
  onSelect,
}: {
  profiles: Profile[];
  currentUserId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b bg-muted/30 text-left text-muted-foreground">
            {["Account", "Status", "Admin", "Studio", "Access"].map((label) => (
              <th
                key={label}
                className="whitespace-nowrap px-4 py-3 font-medium"
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {profiles.map((profile) => {
            const admin = profile.product_access?.admin;
            const studio = profile.product_access?.studio;
            const adminRole = admin?.active ? admin.roles[0] : null;
            return (
              <tr key={profile.user_id} className="border-b last:border-0">
                <td className="px-4 py-3">
                  <p className="font-medium">
                    {profile.email || "Unknown email"}
                    {profile.user_id === currentUserId && (
                      <span className="ml-2 text-xs text-muted-foreground">
                        (You)
                      </span>
                    )}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {[profile.first_name, profile.last_name]
                      .filter(Boolean)
                      .join(" ")}
                  </p>
                </td>
                <td className="px-4 py-3">
                  <Badge variant="secondary">
                    {profile.status ?? "Pending setup"}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <Badge variant={adminRole ? "default" : "secondary"}>
                    {adminRole === "admin.full_access"
                      ? "Full access"
                      : adminRole === "admin.viewer"
                        ? "Viewer"
                        : (adminRole ?? "No access")}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <Badge
                    variant={
                      studio?.active && studio.roles.length > 0
                        ? "success"
                        : "secondary"
                    }
                  >
                    {studio?.active && studio.roles.length > 0
                      ? studio.roles[0] === "studio.member"
                        ? "Member"
                        : studio.roles[0]
                      : "No access"}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <Button size="sm" variant="outline" asChild className="mr-2">
                    <Link href={"/access-control?user=" + profile.user_id}>
                      Permissions
                    </Link>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label={`View access for ${profile.email}`}
                    onClick={() => onSelect(profile.user_id)}
                  >
                    View access
                  </Button>
                </td>
              </tr>
            );
          })}
          {!profiles.length && (
            <tr>
              <td colSpan={5} className="p-8 text-center text-muted-foreground">
                No matching users.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
