import { describe, expect, it } from "vitest";

import {
  getSurfaceApps,
  toApplicationNavigationItem,
} from "@/lib/config/hub-config";

describe("Studio navigation adapter", () => {
  it("preserves active product and nested destination state", () => {
    const app = getSurfaceApps().find(
      (candidate) => candidate.id === "game-hub",
    );

    expect(app).toBeDefined();

    const item = toApplicationNavigationItem(app!, "game-hub", "chess");

    expect(item.isActive).toBe(true);
    expect(item.defaultOpen).toBe(true);
    expect(item.children?.find((child) => child.id === "chess")).toMatchObject({
      isActive: true,
      href: "/games/chess",
    });
  });

  it("keeps external surfaces explicit for the shared renderer", () => {
    const app = getSurfaceApps().find((candidate) => candidate.externalUrl);

    expect(app).toBeDefined();

    const item = toApplicationNavigationItem(app!);

    expect(item.external).toBe(true);
    expect(item.href).toBe(app!.externalUrl);
  });
});

it("keeps finance entry as home and management in separate sidebar routes", () => {
  const app = getSurfaceApps().find((a) => a.id === "expense-tracker")!;
  expect(app.url).toBe("/expenses");
  expect(app.navItems.map((n) => n.url)).toEqual([
    "/expenses",
    "/expenses/dashboard",
    "/expenses/accounts",
    "/expenses/categories",
    "/expenses/budgets",
    "/expenses/settings",
  ]);
  const tree = toApplicationNavigationItem(app, "expense-tracker", "accounts");
  expect(tree.children?.filter((n) => n.isActive).map((n) => n.href)).toEqual([
    "/expenses/accounts",
  ]);
});

it("separates Scratchpad settings from the status board in navigation", () => {
  const app = getSurfaceApps().find((a) => a.id === "scratchpad")!;
  expect(app.navItems.map((n) => n.url)).toEqual([
    "/scratchpad",
    "/scratchpad/settings",
  ]);
  const nav = toApplicationNavigationItem(app, "scratchpad", "settings");
  expect(nav.children?.filter((n) => n.isActive).map((n) => n.href)).toEqual([
    "/scratchpad/settings",
  ]);
});
