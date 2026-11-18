"use client";

import { LayoutGrid } from "lucide-react";
import { applicationUrl } from "@jayantgoyal/web-urls";
import { useTransition } from "react";

import {
  buildAuthAccountSecurityUrl,
  buildAuthLogoutUrl,
} from "@jayantgoyal/web-auth/entry";
import { ApplicationUserMenu } from "@jayantgoyal/web-ui/application-user-menu";

export function TopbarUserMenu({
  user,
  inSidebar = false,
}: {
  user: { name: string; email: string; avatarUrl?: string | null };
  inSidebar?: boolean;
}) {
  const [isSigningOut, startSigningOut] = useTransition();

  function openSettings() {
    window.location.href = buildAuthAccountSecurityUrl({
      requestUrl: window.location.href,
    }).toString();
  }

  function signOut() {
    window.location.href = buildAuthLogoutUrl({
      requestUrl: window.location.href,
    }).toString();
  }

  return (
    <ApplicationUserMenu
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
      user={user}
      inSidebar={inSidebar}
      onSettings={openSettings}
      onSignOut={() => {
        startSigningOut(signOut);
      }}
      isSigningOut={isSigningOut}
    />
  );
}
