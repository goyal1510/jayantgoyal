"use client";

import { usePathname, useSearchParams } from "next/navigation";

import {
  BreadcrumbTrail,
  type BreadcrumbTrailItem,
} from "@jayantgoyal/web-ui/application-shell";

import { getAppById, HUB_APPS } from "@/lib/config/hub-config";
import { getStudioProduct } from "@/lib/config/studio-inventory";
import {
  getStudioSurface,
  type StudioSurfaceId,
} from "@/lib/config/studio-surfaces";
import { getToolByPath, toolCategories } from "@/lib/tools/tools";

function getSurfaceBreadcrumb(id: StudioSurfaceId) {
  const surface = getStudioSurface(id);
  return { appName: surface.name, appHref: surface.href, pageName: null };
}

function withSearchParams(
  pathname: string,
  searchParams: URLSearchParams,
  keys: string[],
) {
  const params = new URLSearchParams();

  for (const key of keys) {
    const value = searchParams.get(key);
    if (value) params.set(key, value);
  }

  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

export function DynamicBreadcrumb() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const { appName, appHref, pageName } = (() => {
    if (pathname.startsWith("/products")) {
      const surface = getStudioSurface("studio-products");
      const slug = pathname.split("/").filter(Boolean)[1];

      return {
        appName: surface.name,
        appHref: withSearchParams(surface.href, searchParams, ["type"]),
        pageName: slug ? (getStudioProduct(slug)?.name ?? "Product") : null,
      };
    }

    if (pathname.startsWith("/games")) {
      const surface = getStudioSurface("game-hub");
      const gameApp = getAppById("game-hub");
      const segments = pathname.split("/").filter(Boolean);

      if (segments.length > 1 && segments[1]) {
        const navItem = gameApp?.navItems.find((item) => item.url === pathname);
        return {
          appName: surface.name,
          appHref: surface.href,
          pageName:
            navItem?.label ??
            segments[1]
              .split("-")
              .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
              .join(" "),
        };
      }

      return getSurfaceBreadcrumb("game-hub");
    }

    if (pathname.startsWith("/tools")) {
      const surface = getStudioSurface("tech-tools");
      const tool = getToolByPath(pathname);

      if (tool) {
        const category = toolCategories.find((candidate) =>
          candidate.tools.some((candidateTool) => candidateTool.id === tool.id),
        );

        return {
          appName: surface.name,
          appHref: withSearchParams(surface.href, searchParams, [
            "category",
            "q",
          ]),
          pageName: category ? `${category.title} / ${tool.title}` : tool.title,
        };
      }

      return getSurfaceBreadcrumb("tech-tools");
    }

    if (pathname === "/spreadsheet" || pathname.startsWith("/spreadsheet/")) {
      return {
        appName: "Spreadsheets",
        appHref: "/spreadsheet",
        pageName: null,
      };
    }

    if (pathname === "/scratchpad" || pathname.startsWith("/scratchpad/")) {
      const surface = getStudioSurface("scratchpad");
      return {
        appName: surface.name,
        appHref: surface.href,
        pageName: pathname === "/scratchpad/settings" ? "Settings" : null,
      };
    }

    if (pathname === "/expenses" || pathname.startsWith("/expenses/")) {
      const surface = getStudioSurface("expense-tracker");
      const page = getAppById("expense-tracker")?.navItems.find(
        (item) => item.url === pathname,
      );
      return {
        appName: surface.name,
        appHref: surface.href,
        pageName: page?.label ?? null,
      };
    }

    if (pathname === "/trash" || pathname.startsWith("/trash/")) {
      return { appName: "File Manager", appHref: "/files", pageName: "Trash" };
    }

    if (pathname === "/files" || pathname.startsWith("/files/")) {
      return getSurfaceBreadcrumb("file-manager");
    }

    if (pathname === "/" || pathname === "") {
      return getSurfaceBreadcrumb("studio-home");
    }

    for (const app of HUB_APPS) {
      for (const navItem of app.navItems) {
        if (navItem.url && pathname === navItem.url) {
          return {
            appName: app.name,
            appHref: app.url ?? app.navItems[0]?.url ?? "/",
            pageName: navItem.label,
          };
        }
      }
    }

    return getSurfaceBreadcrumb("studio-home");
  })();

  const items: BreadcrumbTrailItem[] = pageName
    ? [
        { id: "application", label: appName, href: appHref },
        { id: "page", label: pageName },
      ]
    : [{ id: "application", label: appName }];

  return <BreadcrumbTrail homeHref="/" items={items} />;
}
