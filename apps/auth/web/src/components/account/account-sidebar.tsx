"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { ShieldCheck, UserRound } from "lucide-react";

import { APP_BRANDS } from "@jayantgoyal/web-brand";
import { AccountTopbarUserMenu } from "@/components/account/account-topbar-user-menu";
import {
  ApplicationSidebarFrame,
  ApplicationSidebarSection,
  type ApplicationNavigationSection,
} from "@jayantgoyal/web-ui/application-shell";

const authBrand = {
  name: APP_BRANDS.auth.name,
  href: "/account/security",
  icon: ShieldCheck,
};

interface AccountSidebarProps
  extends Omit<
    React.ComponentProps<typeof ApplicationSidebarFrame>,
    "brand" | "children" | "footer"
  > {
  user: { name: string; email: string; avatarUrl?: string | null };
}

export function AccountSidebar({
  user,
  className,
  ...props
}: AccountSidebarProps) {
  const pathname = usePathname();
  const section: ApplicationNavigationSection = {
    id: "account",
    label: "Account",
    items: [
      {
        id: "profile",
        label: "Profile",
        href: "/account/profile",
        icon: UserRound,
        isActive: pathname === "/account/profile",
      },
      {
        id: "security",
        label: "Security",
        href: "/account/security",
        icon: ShieldCheck,
        isActive: pathname === "/account/security" || pathname === "/account",
      },
    ],
  };
  return (
    <ApplicationSidebarFrame
      brand={authBrand}
      className={className}
      footer={<AccountTopbarUserMenu user={user} inSidebar />}
      {...props}
    >
      <ApplicationSidebarSection section={section} />
    </ApplicationSidebarFrame>
  );
}
