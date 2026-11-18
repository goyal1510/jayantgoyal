"use client";

import * as React from "react";
import Link from "next/link";
import { User, ShieldCheck } from "lucide-react";

import {
  buildAuthAccountSecurityUrl,
  buildAuthLogoutUrl,
} from "@jayantgoyal/web-auth/entry";
import { readAdminNavigationAccess } from "@jayantgoyal/web-auth/navigation";
import { applicationUrl } from "@jayantgoyal/web-urls";
import { ApplicationUserMenu } from "@jayantgoyal/web-ui/application-user-menu";
import { Button } from "@jayantgoyal/web-ui/button";
import { Skeleton } from "@jayantgoyal/web-ui/skeleton";
import { cn } from "@jayantgoyal/web-ui/lib/utils";

type StudioUser = { name: string; email: string; avatarUrl: string | null };

const fallbackUser: StudioUser = {
  name: "User",
  email: "user@example.com",
  avatarUrl: null,
};
export function TopbarUserMenu({ inSidebar = false }: { inSidebar?: boolean }) {
  const [user, setUser] = React.useState<StudioUser | null>(null);
  const [isUserLoading, setIsUserLoading] = React.useState(true);
  const requestRef = React.useRef<AbortController | null>(null);
  const [isSigningOut, startSigningOut] = React.useTransition();

  const loadUser = React.useCallback(async () => {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    try {
      const response = await fetch("/api/account/init", {
        cache: "no-store",
        signal: controller.signal,
      });
      if (!response.ok) {
        if (!controller.signal.aborted) setUser(null);
        return;
      }

      const payload = (await response.json()) as
        | {
            user?: {
              name?: string;
              email?: string;
              avatarUrl?: string | null;
            };
          }
        | undefined;

      if (controller.signal.aborted) return;
      if (!payload?.user) {
        setUser(null);
        return;
      }

      const userData: StudioUser = {
        name: payload.user.name?.trim() || fallbackUser.name,
        email: payload.user.email?.trim() || fallbackUser.email,
        avatarUrl: payload.user.avatarUrl?.trim() || null,
      };
      setUser(userData);
    } catch {
      if (!controller.signal.aborted) setUser(null);
    } finally {
      if (!controller.signal.aborted) setIsUserLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadUser();
    const refresh = () => void loadUser();
    window.addEventListener("focus", refresh);

    let unsubscribe: (() => void) | undefined;
    let disposed = false;
    void import("@/lib/supabase/client")
      .then(({ createSupabaseBrowserClient: createClient }) => {
        if (disposed) return;
        const supabase = createClient();
        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange((event) => {
          if (event === "SIGNED_OUT") {
            requestRef.current?.abort();
            setUser(null);
            setIsUserLoading(false);
          } else if (
            event === "SIGNED_IN" ||
            event === "TOKEN_REFRESHED" ||
            event === "MFA_CHALLENGE_VERIFIED"
          ) {
            void loadUser();
          }
        });
        unsubscribe = () => subscription.unsubscribe();
      })
      .catch(() => undefined);

    return () => {
      disposed = true;
      requestRef.current?.abort();
      window.removeEventListener("focus", refresh);
      unsubscribe?.();
    };
  }, [loadUser]);

  const loadNavigationLinks = React.useCallback(async (signal: AbortSignal) => {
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

  const handleSettings = React.useCallback(() => {
    window.location.href = buildAuthAccountSecurityUrl({
      requestUrl: window.location.href,
    }).toString();
  }, []);

  const handleSignOut = React.useCallback(() => {
    window.location.href = buildAuthLogoutUrl({
      requestUrl: window.location.href,
    }).toString();
  }, []);

  if (isUserLoading) {
    return (
      <div
        className="flex h-9 items-center gap-2 px-1"
        aria-label="Loading user"
      >
        <Skeleton className="size-8 rounded-full" />
        <Skeleton
          className={cn(
            "h-4 w-20 group-data-[collapsible=icon]:hidden",
            !inSidebar && "hidden sm:block",
          )}
        />
      </div>
    );
  }

  if (!user) {
    return (
      <Button
        asChild
        variant="ghost"
        className={cn(
          "h-9 rounded-full px-3",
          inSidebar &&
            "h-9 w-full justify-start rounded-lg group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0!",
        )}
      >
        <Link href="/welcome" aria-label="Sign in">
          <User className="size-4" />
          <span
            className={cn(
              "group-data-[collapsible=icon]:hidden",
              !inSidebar && "hidden sm:inline",
            )}
          >
            Sign in
          </span>
        </Link>
      </Button>
    );
  }

  return (
    <ApplicationUserMenu
      user={user}
      loadNavigationLinks={loadNavigationLinks}
      inSidebar={inSidebar}
      termsHref="/terms-conditions"
      onSettings={handleSettings}
      onSignOut={() => {
        startSigningOut(handleSignOut);
      }}
      isSigningOut={isSigningOut}
    />
  );
}
