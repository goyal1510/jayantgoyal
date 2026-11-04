"use client";

import { useEffect, useState } from "react";
import {
  CircleUserRound,
  FileText,
  Grip,
  LayoutGrid,
  ShieldCheck,
  User,
} from "lucide-react";

import { buildAuthAccountSecurityUrl } from "@jayantgoyal/web-auth/entry";
import { applicationUrl } from "@jayantgoyal/web-urls";
import { Button } from "./button";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

import { usePathname } from "next/navigation";
import { cn } from "../lib/utils";

/** Cross-app navigation; live access only controls discovery, never authorization. */
export function AppsLauncher({
  currentApp,
  editorial = false,
}: {
  currentApp: "portfolio" | "studio" | "admin" | "auth";
  editorial?: boolean;
}) {
  const pathname = usePathname();
  const currentId =
    currentApp === "auth"
      ? "account"
      : currentApp === "portfolio" &&
          (pathname === "/blog" || pathname.startsWith("/blog/"))
        ? "blog"
        : currentApp;
  const [open, setOpen] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [accountHref, setAccountHref] = useState(
    applicationUrl(
      "auth",
      "/account/security",
      process.env.NEXT_PUBLIC_AUTH_URL,
    ),
  );

  useEffect(() => {
    if (!open) return;
    let controller: AbortController | undefined;

    const refreshAccess = async () => {
      controller?.abort();
      const request = new AbortController();
      controller = request;
      try {
        const response = await fetch(
          new URL(
            "/api/apps",
            buildAuthAccountSecurityUrl({ requestUrl: window.location.href }),
          ),
          {
            credentials: "include",
            cache: "no-store",
            signal: request.signal,
          },
        );
        if (!response.ok) throw new Error("App access unavailable");
        const payload: { isAuthenticated?: boolean; hasAdminAccess?: boolean } =
          await response.json();
        if (!request.signal.aborted) {
          setShowAdmin(
            payload.isAuthenticated === false ||
              (payload.isAuthenticated === true &&
                payload.hasAdminAccess === true),
          );
        }
      } catch {
        if (!request.signal.aborted) setShowAdmin(false);
      }
    };

    void refreshAccess();
    window.addEventListener("focus", refreshAccess);
    return () => {
      controller?.abort();
      window.removeEventListener("focus", refreshAccess);
    };
  }, [open]);

  const apps = [
    {
      id: "studio",
      name: "Studio",
      href:
        currentApp === "studio"
          ? "/"
          : applicationUrl("studio", "/", process.env.NEXT_PUBLIC_STUDIO_URL),
      icon: LayoutGrid,
      color: "text-blue-600 dark:text-blue-400",
    },
    {
      id: "portfolio",
      name: "Portfolio",
      href:
        currentApp === "portfolio"
          ? "/"
          : applicationUrl(
              "portfolio",
              "/",
              process.env.NEXT_PUBLIC_PORTFOLIO_URL,
            ),
      icon: User,
      color: "text-emerald-600 dark:text-emerald-400",
    },
    {
      id: "blog",
      name: "Blog",
      href:
        currentApp === "portfolio"
          ? "/blog"
          : applicationUrl(
              "portfolio",
              "/blog",
              process.env.NEXT_PUBLIC_PORTFOLIO_URL,
            ),
      icon: FileText,
      color: "text-orange-600 dark:text-orange-400",
    },
    {
      id: "account",
      name: "Account",
      href: accountHref,
      icon: CircleUserRound,
      color: "text-sky-600 dark:text-sky-400",
    },
    ...(showAdmin
      ? [
          {
            id: "admin",
            name: "Admin",
            href: applicationUrl(
              "admin",
              "/",
              process.env.NEXT_PUBLIC_ADMIN_URL,
            ),
            icon: ShieldCheck,
            color: "text-violet-600 dark:text-violet-400",
          },
        ]
      : []),
  ];

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        setShowAdmin(false);
        if (nextOpen) {
          setAccountHref(
            buildAuthAccountSecurityUrl({
              requestUrl: window.location.href,
            }).toString(),
          );
        }
        setOpen(nextOpen);
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn(
            "size-10 rounded-none",
            editorial && "text-[var(--ink)] hover:bg-[var(--paper-deep)]",
          )}
          aria-label="Constella"
          title="Constella"
        >
          <Grip className="size-5" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className={cn(
          "z-[120] w-80 rounded-2xl p-3",
          editorial &&
            "border-[var(--line)] bg-[var(--paper-bright)] text-[var(--ink)]",
        )}
        aria-label="Constella"
      >
        <h2 className="px-3 pb-3 pt-1 text-center text-sm font-semibold">
          Constella
        </h2>
        <nav
          aria-label="Applications"
          className={cn(
            "grid grid-cols-3 gap-1 rounded-xl bg-muted/40 p-2",
            editorial && "bg-[var(--paper)]",
          )}
        >
          {apps.map(({ id, name, href, icon: Icon, color }) => (
            <a
              key={id}
              href={href}
              aria-current={id === currentId ? "true" : undefined}
              onClick={() => setOpen(false)}
              className={cn(
                "flex min-h-24 flex-col items-center justify-center gap-2 rounded-xl px-2 py-3 text-sm transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-current:bg-accent",
                editorial &&
                  "hover:bg-[var(--paper-deep)] aria-current:bg-[var(--paper-deep)]",
              )}
            >
              <span
                className={`flex size-11 items-center justify-center rounded-2xl ${editorial ? "bg-[var(--paper-bright)]" : "bg-background"} ${color}`}
              >
                <Icon className="size-6" aria-hidden="true" />
              </span>
              <span>{name}</span>
            </a>
          ))}
        </nav>
      </PopoverContent>
    </Popover>
  );
}
