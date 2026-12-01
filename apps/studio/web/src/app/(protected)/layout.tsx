import Link from "next/link";
import type { ReactNode } from "react";
import { cookies, headers } from "next/headers";

import { AppSidebar } from "@/components/sidebar/app-sidebar";
import { DynamicBreadcrumb } from "@/components/sidebar/dynamic-breadcrumb";
import { LazyMotionProvider } from "@jayantgoyal/web-ui/lazy-motion-provider";
import { ApplicationShell } from "@jayantgoyal/web-ui/application-shell";
import { ApplicationTopbar } from "@jayantgoyal/web-ui/application-topbar";
import type { ApplicationQuickTool } from "@jayantgoyal/web-ui/application-quick-tools";
import { Calculator, FolderOpen, NotebookPen } from "lucide-react";
import {
  SIDEBAR_STATE_COOKIE_NAME,
  SIDEBAR_WIDTH_COOKIE_NAME,
  parseSidebarPreferences,
} from "@jayantgoyal/web-ui/lib/sidebar-preferences";
import { RouteChangeProvider } from "@jayantgoyal/web-ui/route-change-provider";
import { PolicyAcceptanceGate } from "@jayantgoyal/web-ui/policy-acceptance-gate";
import { AuthGateWrapper } from "@/components/auth/auth-gate";
import { LazyCommandPalette } from "@/components/providers/lazy-components";
import { AuthToast } from "@/components/auth/auth-toast";
import { DynamicBreadcrumbJsonLd } from "@/components/seo/dynamic-breadcrumb-jsonld";

import { QuickCalculator } from "@/components/quick-tools/calculator";
import { QuickCapture } from "@/components/quick-tools/quick-capture";
import { QuickFilePicker } from "@/components/quick-tools/file-picker";
import { QuickToolSignIn } from "@/components/quick-tools/sign-in";

const quickTools = (isAuthenticated: boolean) =>
  [
    {
      id: "calculator",
      label: "Calculator",
      icon: (
        <Calculator
          aria-hidden="true"
          className="text-sky-600 dark:text-sky-400"
        />
      ),
      content: <QuickCalculator />,
    },
    {
      id: "scratchpad",
      closeOnNavigate: true,
      label: "Sync Scratchpad",
      icon: (
        <NotebookPen
          aria-hidden="true"
          className="text-violet-600 dark:text-violet-400"
        />
      ),
      content: isAuthenticated ? (
        <QuickCapture />
      ) : (
        <QuickToolSignIn>
          Sign in to save cards to your Scratchpad.
        </QuickToolSignIn>
      ),
    },
    {
      id: "file-picker",
      closeOnNavigate: true,
      label: "File Picker",
      icon: (
        <FolderOpen
          aria-hidden="true"
          className="text-emerald-600 dark:text-emerald-400"
        />
      ),
      content: isAuthenticated ? (
        <QuickFilePicker />
      ) : (
        <QuickToolSignIn>
          Sign in to browse and attach your files.
        </QuickToolSignIn>
      ),
    },
  ] satisfies readonly ApplicationQuickTool[];

export default async function ProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);

  const isAuthenticated = Boolean(headerStore.get("x-user-id"));
  const spreadsheetEditor = headerStore
    .get("x-pathname")
    ?.startsWith("/spreadsheet/");
  const sidebarPreferences = parseSidebarPreferences({
    state: cookieStore.get(SIDEBAR_STATE_COOKIE_NAME)?.value,
    width: cookieStore.get(SIDEBAR_WIDTH_COOKIE_NAME)?.value,
  });

  return (
    <>
      {isAuthenticated && <PolicyAcceptanceGate />}
      <AuthToast />
      <DynamicBreadcrumbJsonLd />
      <ApplicationShell
        quickTools={quickTools(isAuthenticated)}
        sidebar={<AppSidebar />}
        header={
          <ApplicationTopbar
            className="border-border bg-background/90"
            breadcrumb={
              <div className="w-full [&_[data-slot=breadcrumb-link]]:inline-flex [&_[data-slot=breadcrumb-link]]:h-8 [&_[data-slot=breadcrumb-link]]:items-center [&_[data-slot=breadcrumb-link]]:justify-center [&_[data-slot=breadcrumb-link]]:rounded-md [&_[data-slot=breadcrumb-link]]:px-2 [&_[data-slot=breadcrumb-link]]:hover:bg-accent [&_[data-slot=breadcrumb-link]]:hover:text-accent-foreground">
                {spreadsheetEditor ? (
                  <Link href="/spreadsheet" className="text-sm font-medium">
                    Spreadsheets
                  </Link>
                ) : (
                  <DynamicBreadcrumb />
                )}
              </div>
            }
            actions={<LazyCommandPalette />}
          />
        }
        contentClassName={
          spreadsheetEditor ? "gap-0 p-0" : "gap-4 p-4 sm:p-6 lg:p-8 xl:p-10"
        }
        {...sidebarPreferences}
      >
        <LazyMotionProvider>
          <RouteChangeProvider>
            <AuthGateWrapper isAuthenticated={isAuthenticated}>
              {children}
            </AuthGateWrapper>
          </RouteChangeProvider>
        </LazyMotionProvider>
      </ApplicationShell>
    </>
  );
}
