import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
const route = vi.hoisted(() => ({ pathname: "/portfolio/blog/post" }));
vi.mock("next/navigation", () => ({ usePathname: () => route.pathname }));
vi.mock("@jayantgoyal/web-ui/sonner", () => ({ toast: { warning: vi.fn() } }));
import { AdminAccessNotice } from "./access-notice";

describe("Portfolio access notice", () => {
  it("shows an accessible yellow header status and a mobile details control for viewers", () => {
    route.pathname = "/portfolio/blog/post";
    const html = renderToStaticMarkup(
      createElement(AdminAccessNotice, { readOnly: true }),
    );
    expect(html).toContain('data-tone="warning"');
    expect(html).toContain('role="note"');
    expect(html).toContain('aria-label="Read-only access. Show details"');
  });
  it("does not warn writers or show a Portfolio notice in unrelated operations", () => {
    expect(
      renderToStaticMarkup(
        createElement(AdminAccessNotice, { readOnly: false }),
      ),
    ).toBe("");
    route.pathname = "/users";
    expect(
      renderToStaticMarkup(
        createElement(AdminAccessNotice, { readOnly: true }),
      ),
    ).toBe("");
  });
});
