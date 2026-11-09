import { PolicyAcceptanceGate } from "@jayantgoyal/web-ui/policy-acceptance-gate";
import { AppsLauncher } from "@jayantgoyal/web-ui/apps-launcher";
import { readOwnProfile } from "@/lib/account-profile";
import { cookies } from "next/headers";

import { AccountBreadcrumb } from "@/components/account/account-breadcrumb";
import { RecoveryReadiness } from "@/components/account/recovery-readiness";
import { AccountSidebar } from "@/components/account/account-sidebar";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  profileDisplayName,
  resolveProfileAvatar,
} from "@jayantgoyal/web-auth/profile";
import { ApplicationShell } from "@jayantgoyal/web-ui/application-shell";
import { ApplicationTopbar } from "@jayantgoyal/web-ui/application-topbar";
import type { ApplicationQuickTool } from "@jayantgoyal/web-ui/application-quick-tools";
import { ListChecks } from "lucide-react";
import { RouteChangeProvider } from "@jayantgoyal/web-ui/route-change-provider";
import {
  SIDEBAR_STATE_COOKIE_NAME,
  SIDEBAR_WIDTH_COOKIE_NAME,
  parseSidebarPreferences,
} from "@jayantgoyal/web-ui/lib/sidebar-preferences";

export default async function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [cookieStore, supabase] = await Promise.all([
    cookies(),
    createSupabaseServerClient(),
  ]);
  const sidebarPreferences = parseSidebarPreferences({
    state: cookieStore.get(SIDEBAR_STATE_COOKIE_NAME)?.value,
    width: cookieStore.get(SIDEBAR_WIDTH_COOKIE_NAME)?.value,
  });
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  const profile = user ? await readOwnProfile(supabase) : null;
  const fullName = profileDisplayName(profile ?? {});
  const avatarUrl = user
    ? await resolveProfileAvatar(supabase, user, profile ?? {})
    : null;

  const quickTools: ApplicationQuickTool[] =
    user && !userError
      ? [
          {
            id: "recovery-readiness",
            label: "Recovery readiness",
            icon: (
              <ListChecks
                aria-hidden="true"
                className="text-emerald-600 dark:text-emerald-400"
              />
            ),
            content: (
              <RecoveryReadiness
                emailVerified={Boolean(user.email_confirmed_at)}
                authenticatorEnabled={Boolean(
                  user.factors?.some(
                    ({ factor_type, status }) =>
                      factor_type === "totp" && status === "verified",
                  ),
                )}
                providers={["Google", "GitHub"].filter((provider) =>
                  user.identities?.some(
                    (identity) => identity.provider === provider.toLowerCase(),
                  ),
                )}
                identityCount={user.identities?.length ?? 0}
              />
            ),
          },
        ]
      : [];

  return (
    <div className="application-surface min-h-svh bg-background">
      <ApplicationShell
        quickTools={quickTools}
        sidebar={
          <AccountSidebar
            user={{
              name: fullName,
              email: user?.email ?? "",
              avatarUrl,
            }}
          />
        }
        header={
          <ApplicationTopbar
            railAction={
              quickTools.length ? <AppsLauncher currentApp="auth" /> : undefined
            }
            actions={
              !quickTools.length ? (
                <AppsLauncher currentApp="auth" />
              ) : undefined
            }
            className="bg-background/90"
            breadcrumb={
              <div className="w-full [&_[data-slot=breadcrumb-link]]:inline-flex [&_[data-slot=breadcrumb-link]]:h-8 [&_[data-slot=breadcrumb-link]]:items-center [&_[data-slot=breadcrumb-link]]:justify-center [&_[data-slot=breadcrumb-link]]:rounded-md [&_[data-slot=breadcrumb-link]]:px-2 [&_[data-slot=breadcrumb-link]]:transition-colors [&_[data-slot=breadcrumb-link]]:hover:bg-accent [&_[data-slot=breadcrumb-link]]:hover:text-accent-foreground">
                <AccountBreadcrumb />
              </div>
            }
          />
        }
        contentClassName="gap-6 p-4 sm:p-6"
        {...sidebarPreferences}
      >
        <PolicyAcceptanceGate />
        <main className="mx-auto w-full max-w-4xl space-y-6">
          <RouteChangeProvider>{children}</RouteChangeProvider>
        </main>
      </ApplicationShell>
    </div>
  );
}
