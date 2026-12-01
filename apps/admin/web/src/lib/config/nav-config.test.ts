import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { PORTFOLIO_WORKSPACE_ROUTES } from "@jayantgoyal/portfolio-contracts";

import {
  adminNavigationDomains,
  getAdminNavigationContext,
  isAdminNavigationItemActive,
  getVisibleAdminNavigationDomains,
} from "./nav-config";
import {
  getCanonicalAdminPath,
  PORTFOLIO_LEGACY_ADMIN_ROUTE_TARGETS,
} from "./portfolio-route-map";

describe("Admin navigation domains", () => {
  it("uses the approved Portfolio, Studio, and Operations organization", () => {
    expect(adminNavigationDomains.map((domain) => domain.label)).toEqual([
      "Portfolio",
      "Studio",
      "Operations",
    ]);
    expect(
      adminNavigationDomains
        .find((domain) => domain.id === "portfolio")
        ?.items.some((item) => item.href === "/portfolio/blog"),
    ).toBe(true);
    expect(
      adminNavigationDomains
        .find((domain) => domain.id === "portfolio")
        ?.items.some((item) => item.href === "/portfolio/home"),
    ).toBe(true);
    expect(
      adminNavigationDomains.find((domain) => domain.id === "studio")?.items,
    ).toEqual([]);
    expect(
      adminNavigationDomains
        .find((domain) => domain.id === "portfolio")
        ?.items.some((item) => item.href === "/portfolio/tech-icons"),
    ).toBe(false);
  });

  it("keeps mutation-only domains separate while viewers retain read access", () => {
    expect(
      getVisibleAdminNavigationDomains("viewer").map((domain) => domain.id),
    ).toEqual(["portfolio", "system"]);
    expect(
      getVisibleAdminNavigationDomains("full_access").map(
        (domain) => domain.id,
      ),
    ).toEqual(["portfolio", "system"]);
    expect(
      adminNavigationDomains
        .find((domain) => domain.id === "system")
        ?.items.map((item) => item.href),
    ).toEqual(["/users", "/access-control", "/policies"]);
  });

  it("maps routes to their app-owned breadcrumb domain", () => {
    expect(getAdminNavigationContext("/blog")?.domain.id).toBe("portfolio");
    expect(getAdminNavigationContext("/blog")?.pageLabel).toBe("Blog");
    expect(getAdminNavigationContext("/users")?.domain.id).toBe("system");
    expect(getAdminNavigationContext("/career")).toBeNull();
    expect(getAdminNavigationContext("/deployments")).toBeNull();
  });

  it("keeps every retired Portfolio destination pointed at one owning workspace", () => {
    expect(PORTFOLIO_LEGACY_ADMIN_ROUTE_TARGETS).toEqual({
      "/portfolio/hero": "/portfolio/home",
      "/portfolio/projects": "/portfolio/work",
      "/portfolio/education": "/portfolio/about",
      "/portfolio/certificates": "/portfolio/experience",
      "/portfolio/activity": "/portfolio/github",
      "/portfolio/writing": "/portfolio/blog",
      "/blog": "/portfolio/blog",
      "/writing": "/portfolio/blog",
      "/portfolio/section-copy": "/portfolio",
      "/portfolio/navigation": "/portfolio",
    });

    for (const [legacyPath, canonicalPath] of Object.entries(
      PORTFOLIO_LEGACY_ADMIN_ROUTE_TARGETS,
    )) {
      expect(getCanonicalAdminPath(legacyPath)).toBe(canonicalPath);
    }
    expect(getCanonicalAdminPath("/portfolio/about")).toBe("/portfolio/about");
  });

  it("keeps every canonical workspace and compatibility route backed by a page", () => {
    const adminRoot = fileURLToPath(new URL("../../../", import.meta.url));
    const canonicalPagePaths = Object.values(PORTFOLIO_WORKSPACE_ROUTES).map(
      (route) =>
        resolve(adminRoot, "src/app/(admin)", `${route.slice(1)}/page.tsx`),
    );

    expect(canonicalPagePaths.every((path) => existsSync(path))).toBe(true);
    for (const legacyPath of Object.keys(
      PORTFOLIO_LEGACY_ADMIN_ROUTE_TARGETS,
    )) {
      const route = legacyPath;
      expect(
        existsSync(
          resolve(adminRoot, "src/app/(admin)", `${route.slice(1)}/page.tsx`),
        ),
      ).toBe(true);
    }
  });

  it("keeps legacy destinations active under their canonical section label", () => {
    expect(getAdminNavigationContext("/portfolio/education")?.pageLabel).toBe(
      "About",
    );
    expect(
      getAdminNavigationContext("/portfolio/certificates")?.pageLabel,
    ).toBe("Experience");
    expect(getAdminNavigationContext("/portfolio/navigation")?.pageLabel).toBe(
      "Overview",
    );
  });
});

it("keeps nested article pages in Blog without selecting Overview", () => {
  const context = getAdminNavigationContext("/portfolio/blog/post-1/edit");
  expect(context?.pageLabel).toBe("Blog");
  const items = adminNavigationDomains.find(
    (domain) => domain.id === "portfolio",
  )!.items;
  expect(
    items
      .filter((item) =>
        isAdminNavigationItemActive("/portfolio/blog/post-1/edit", item),
      )
      .map((item) => item.label),
  ).toEqual(["Blog"]);
});
