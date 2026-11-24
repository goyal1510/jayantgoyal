"use client";

import { usePathname } from "next/navigation";

import {
  BreadcrumbTrail,
  type BreadcrumbTrailItem,
} from "@jayantgoyal/web-ui/application-shell";
import { getAdminNavigationContext } from "@/lib/config/nav-config";

export function DynamicBreadcrumb() {
  const pathname = usePathname();

  const context = getAdminNavigationContext(pathname);
  const items: BreadcrumbTrailItem[] = context
    ? [
        {
          id: "group",
          label: context.domain.label,
          href: context.pageLabel
            ? (context.domain.homeHref ?? undefined)
            : undefined,
        },
        ...(context.pageLabel
          ? [{ id: "page", label: context.pageLabel }]
          : []),
      ]
    : [];
  if (pathname.startsWith("/portfolio/blog/")) {
    const blog = items.find((item) => item.id === "page");
    if (blog) blog.href = "/portfolio/blog";
    items.push({
      id: "post",
      label:
        pathname === "/portfolio/blog/new"
          ? "New Post"
          : pathname.endsWith("/edit")
            ? "Edit Post"
            : "Post",
    });
  }

  const mobileItems = pathname.startsWith("/portfolio/blog/")
    ? items.filter((item) => item.id === "page")
    : items.slice(-1);

  return (
    <>
      <div className="sm:hidden">
        <BreadcrumbTrail homeHref="/portfolio" items={mobileItems} />
      </div>
      <div className="hidden sm:block">
        <BreadcrumbTrail homeHref="/portfolio" items={items} />
      </div>
    </>
  );
}
