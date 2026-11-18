"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";

import { readAdminNavigationAccess } from "@jayantgoyal/web-auth/navigation";
import { applicationUrl } from "@jayantgoyal/web-urls";
import { ShieldCheck, LayoutGrid } from "lucide-react";
import { ApplicationUserMenu } from "@jayantgoyal/web-ui/application-user-menu";

export function AccountTopbarUserMenu({
  user,
  inSidebar = false,
}: {
  user: { name: string; email: string; avatarUrl?: string | null };
  inSidebar?: boolean;
}) {
  const router = useRouter();
  const loadNavigationLinks = useCallback(async (signal: AbortSignal) => {
    const allowed = await readAdminNavigationAccess(
      window.location.href,
      signal,
    );
    return allowed
      ? [
          {
            label: "Admin",
            href: applicationUrl(
              "admin",
              "/",
              process.env.NEXT_PUBLIC_ADMIN_URL,
            ),
            icon: <ShieldCheck className="size-4 text-muted-foreground" />,
          },
        ]
      : [];
  }, []);

  return (
    <ApplicationUserMenu
      user={user}
      inSidebar={inSidebar}
      loadNavigationLinks={loadNavigationLinks}
      navigationLinks={[
        {
          label: "Studio",
          icon: <LayoutGrid className="size-4 text-muted-foreground" />,
          href: applicationUrl(
            "studio",
            "/",
            process.env.NEXT_PUBLIC_STUDIO_URL,
          ),
        },
      ]}
      onSettings={() => router.push("/account/security")}
      onSignOut={() => {
        window.location.href = "/logout";
      }}
    />
  );
}
