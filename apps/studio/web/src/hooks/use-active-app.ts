import { useMemo } from "react";
import type { AppConfig } from "@/lib/config/hub-config";

/** Route-to-app mapping rules */
const ROUTE_MAP: {
  prefix: string;
  appId: string;
  navResolver?: (pathname: string) => string | undefined;
}[] = [
  { prefix: "/products", appId: "studio-products" },
  { prefix: "/games", appId: "game-hub" },
  { prefix: "/tools", appId: "tech-tools" },
  { prefix: "/spreadsheet", appId: "spreadsheet" },
  {
    prefix: "/scratchpad",
    appId: "scratchpad",
    navResolver: (pathname) =>
      pathname === "/scratchpad" ? "board" : pathname.split("/")[2],
  },
  {
    prefix: "/expenses",
    appId: "expense-tracker",
    navResolver: (pathname) =>
      pathname === "/expenses" ? "entry" : pathname.split("/")[2],
  },
  { prefix: "/files", appId: "file-manager", navResolver: () => "files" },
  { prefix: "/trash", appId: "file-manager", navResolver: () => "trash" },
  { prefix: "/about", appId: "portfolio", navResolver: () => "about" },
  { prefix: "/writing", appId: "blog" },
  { prefix: "/blogs", appId: "blog" },
  { prefix: "/blog", appId: "blog" },
];

/**
 * Determines the active app and nav item based on the current pathname.
 */
export function useActiveApp(
  pathname: string,
  apps: AppConfig[],
  rootAppId = "portfolio",
) {
  return useMemo(
    () => resolveActiveApp(pathname, apps, rootAppId),
    [pathname, apps, rootAppId],
  );
}

/** Resolve sidebar selection for nested workspace routes without matching similarly named paths. */
export function resolveActiveApp(
  pathname: string,
  apps: AppConfig[],
  rootAppId = "portfolio",
) {
  // Check route map
  for (const route of ROUTE_MAP) {
    if (pathname === route.prefix || pathname.startsWith(route.prefix + "/")) {
      const navId = route.navResolver?.(pathname);

      // For game-hub, resolve nav from app config
      if (route.appId === "game-hub" && !navId) {
        const gameApp = apps.find((a) => a.id === "game-hub");
        const activeNav = gameApp?.navItems.find((n) => n.url === pathname);
        return {
          activeAppId: "game-hub",
          activeNavId: activeNav?.id ?? "dashboard",
        };
      }

      return { activeAppId: route.appId, activeNavId: navId };
    }
  }

  // Portfolio root
  if (pathname === "/" || pathname === "") {
    return {
      activeAppId: rootAppId,
      activeNavId: rootAppId === "portfolio" ? "home" : undefined,
    };
  }

  // Check all app nav items as fallback
  for (const app of apps) {
    for (const navItem of app.navItems) {
      if (navItem.url && pathname === navItem.url) {
        return { activeAppId: app.id, activeNavId: navItem.id };
      }
    }
  }

  return { activeAppId: rootAppId, activeNavId: undefined };
}
