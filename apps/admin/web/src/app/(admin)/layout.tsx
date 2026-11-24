import { PolicyAcceptanceGate } from "@jayantgoyal/web-ui/policy-acceptance-gate";
import { readAdminShell } from "@/lib/shell-data";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AppSidebar } from "@/components/sidebar/app-sidebar";
import { AdminAccessNotice } from "@/components/header/access-notice";
import { AdminCommandPalette } from "@/components/header/command-palette";
import { DynamicBreadcrumb } from "@/components/sidebar/dynamic-breadcrumb";
import { ApplicationShell } from "@jayantgoyal/web-ui/application-shell";
import { ApplicationTopbar } from "@jayantgoyal/web-ui/application-topbar";
import { type ApplicationQuickTool } from "@jayantgoyal/web-ui/application-quick-tools";
import { ListChecks, ListTodo } from "lucide-react";
import { QuickBlogTool } from "@/components/quick-tools/blog-tools";
import { LazyMotionProvider } from "@jayantgoyal/web-ui/lazy-motion-provider";
import {
  SIDEBAR_STATE_COOKIE_NAME,
  SIDEBAR_WIDTH_COOKIE_NAME,
  parseSidebarPreferences,
} from "@jayantgoyal/web-ui/lib/sidebar-preferences";
import { RouteChangeProvider } from "@jayantgoyal/web-ui/route-change-provider";
import {
  profileDisplayName,
  resolveProfileAvatar,
} from "@jayantgoyal/web-auth/profile";
import type { UserRole } from "@/lib/types";

function getQuickTools(canEdit: boolean) {
  return [
    {
      id: "content-queue",
      closeOnNavigate: true,
      label: "Content Queue",
      icon: (
        <ListTodo
          aria-hidden="true"
          className="text-amber-600 dark:text-amber-400"
        />
      ),
      content: <QuickBlogTool canEdit={canEdit} />,
    },
    {
      id: "publish-checks",
      closeOnNavigate: true,
      label: "Publish Checks",
      icon: (
        <ListChecks
          aria-hidden="true"
          className="text-emerald-600 dark:text-emerald-400"
        />
      ),
      content: <QuickBlogTool checks canEdit={canEdit} />,
    },
  ] satisfies readonly ApplicationQuickTool[];
}

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createSupabaseServerClient();
  const cookieStore = await cookies();
  const sidebarPreferences = parseSidebarPreferences({
    state: cookieStore.get(SIDEBAR_STATE_COOKIE_NAME)?.value,
    width: cookieStore.get(SIDEBAR_WIDTH_COOKIE_NAME)?.value,
  });

  const { user, profile } = await readAdminShell();
  if (!user) redirect("/welcome");
  if (!profile?.canEnter) redirect("/unauthorized");
  const accessLevel = profile.canUpdate ? "full_access" : "viewer";

  const fullName = profileDisplayName(profile, "User");
  const avatarUrl = await resolveProfileAvatar(supabase, user, profile);

  const authUser = {
    id: user.id,
    email: user.email ?? "",
    name: fullName,
    avatarUrl,
    role: accessLevel as UserRole,
  };

  return (
    <ApplicationShell
      quickTools={getQuickTools(profile.canUpdate)}
      sidebar={<AppSidebar user={authUser} />}
      header={
        <ApplicationTopbar
          breadcrumb={<DynamicBreadcrumb />}
          center={
            profile.canUpdate ? undefined : <AdminAccessNotice readOnly />
          }
          actions={<AdminCommandPalette role={authUser.role} />}
        />
      }
      contentClassName="gap-4 p-4 sm:p-6"
      {...sidebarPreferences}
    >
      <PolicyAcceptanceGate />
      <LazyMotionProvider>
        <RouteChangeProvider>{children}</RouteChangeProvider>
      </LazyMotionProvider>
    </ApplicationShell>
  );
}
