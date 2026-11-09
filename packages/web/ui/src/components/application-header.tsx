"use client";

import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { Home } from "lucide-react";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "./breadcrumb";
import { Separator } from "./separator";
import { SidebarTrigger } from "./sidebar";
import { cn } from "../lib/utils";

export interface BreadcrumbTrailItem {
  id: string;
  label: string;
  href?: string;
}

export function ApplicationHeader({
  breadcrumb,
  actions,
  railAction,
  className,
  sidebarControl,
}: {
  breadcrumb: ReactNode;
  actions?: ReactNode;
  railAction?: ReactNode;
  className?: string;
  sidebarControl?: ReactNode;
}) {
  return (
    <header
      className={cn(
        "sticky top-0 z-20 flex h-[var(--application-header-height)] max-w-full shrink-0 items-center gap-2 border-b border-border bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/80",
        railAction != null && "pr-0",
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
        {sidebarControl ?? (
          <>
            <SidebarTrigger className="-ml-1 shrink-0 md:hidden" />
            <Separator
              orientation="vertical"
              className="mr-2 h-4 shrink-0 md:hidden"
            />
          </>
        )}
        <div className="min-w-0 flex-1 overflow-hidden">{breadcrumb}</div>
      </div>
      {actions != null && (
        <div className="flex shrink-0 items-center gap-2">{actions}</div>
      )}
      {railAction != null && (
        <div className="flex w-[var(--application-quick-tools-width)] shrink-0 items-center justify-center border-l border-transparent">
          {railAction}
        </div>
      )}
    </header>
  );
}

export function BreadcrumbTrail({
  homeHref,
  items,
}: {
  homeHref: string;
  items: BreadcrumbTrailItem[];
}) {
  return (
    <Breadcrumb className="min-w-0 flex-1 max-w-full">
      <BreadcrumbList className="flex-nowrap overflow-hidden">
        <BreadcrumbItem className="shrink-0">
          <BreadcrumbLink asChild>
            <Link
              href={homeHref}
              aria-label="Home"
              className="flex items-center justify-center"
            >
              <Home className="size-4" />
            </Link>
          </BreadcrumbLink>
        </BreadcrumbItem>
        {items.map((item, index) => {
          const isLast = index === items.length - 1;

          return (
            <Fragment key={item.id}>
              <BreadcrumbSeparator className="shrink-0" />
              <BreadcrumbItem
                className={isLast ? "min-w-0 flex-1" : "shrink-0 max-w-[200px]"}
              >
                {item.href ? (
                  <BreadcrumbLink asChild>
                    <Link href={item.href} className="truncate block">
                      {item.label}
                    </Link>
                  </BreadcrumbLink>
                ) : (
                  <BreadcrumbPage className="truncate block">
                    {item.label}
                  </BreadcrumbPage>
                )}
              </BreadcrumbItem>
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
