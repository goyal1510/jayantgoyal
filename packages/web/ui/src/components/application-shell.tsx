"use client";

import type {
  ComponentProps,
  ElementType,
  MouseEventHandler,
  ReactNode,
} from "react";
import Link from "next/link";
import { ChevronRight, PanelLeftClose, PanelLeftOpen } from "lucide-react";

import { ApplicationFooter } from "./application-footer";
import {
  ApplicationQuickTools,
  type ApplicationQuickTool,
} from "./application-quick-tools";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  SidebarInset,
  SidebarProvider,
  useSidebar,
} from "./sidebar";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "./collapsible";
import { cn } from "../lib/utils";

export interface ApplicationBrand {
  name: string;
  href: string;
  icon: ElementType<{ className?: string }>;
}

export interface ApplicationNavigationItem {
  id: string;
  label: string;
  href?: string;
  icon: ElementType<{ className?: string }>;
  iconClassName?: string;
  isActive?: boolean;
  external?: boolean;
  onSelect?: MouseEventHandler<HTMLAnchorElement>;
  children?: ApplicationNavigationItem[];
  defaultOpen?: boolean;
}

export interface ApplicationNavigationSection {
  id: string;
  label: string;
  items: ApplicationNavigationItem[];
}

function closeMobileSidebar(
  isMobile: boolean,
  setOpenMobile: (open: boolean) => void,
) {
  if (isMobile) setOpenMobile(false);
}

export function ApplicationBrandHeader({ brand }: { brand: ApplicationBrand }) {
  const { isMobile, setOpenMobile } = useSidebar();

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          size="lg"
          className="h-9 py-0 data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
          asChild
        >
          <Link
            href={brand.href}
            onClick={() => closeMobileSidebar(isMobile, setOpenMobile)}
          >
            <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground transition-opacity group-data-[collapsible=icon]:opacity-0">
              <brand.icon className="size-4" />
            </div>
            <div className="grid flex-1 text-left text-sm leading-tight">
              <span className="truncate font-semibold">{brand.name}</span>
            </div>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

/** Desktop-only control for collapsing an open product navigation rail. */
export function ApplicationSidebarCollapseButton() {
  const { isMobile, state, toggleSidebar } = useSidebar();

  if (isMobile || state === "collapsed") return null;

  return (
    <button
      type="button"
      className="m-0 inline-flex size-9 shrink-0 items-center justify-center rounded-lg border-0 bg-transparent p-0 text-sidebar-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring"
      onClick={toggleSidebar}
      aria-label="Collapse sidebar"
      title="Collapse sidebar"
    >
      <PanelLeftClose className="size-5" strokeWidth={1.8} />
    </button>
  );
}

/** Desktop-only control that turns the collapsed brand into an expand control. */
export function ApplicationSidebarExpandButton() {
  const { isMobile, state, toggleSidebar } = useSidebar();

  if (isMobile || state === "expanded") return null;

  return (
    <button
      type="button"
      className="absolute inset-0 z-10 m-0 inline-flex size-8 items-center justify-center rounded-lg border-0 bg-sidebar-primary p-0 text-sidebar-primary-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring"
      onClick={toggleSidebar}
      aria-label="Expand sidebar"
      title="Expand sidebar"
    >
      <PanelLeftOpen className="size-5" strokeWidth={2} />
    </button>
  );
}

export interface ApplicationSidebarFrameProps
  extends Omit<ComponentProps<typeof Sidebar>, "children"> {
  brand: ApplicationBrand;
  children: ReactNode;
  footer?: ReactNode;
  headerClassName?: string;
  contentClassName?: string;
  footerClassName?: string;
}

export interface ApplicationShellProps
  extends Omit<ComponentProps<typeof SidebarProvider>, "children"> {
  sidebar: ReactNode;
  header?: ReactNode;
  footer?: ReactNode;
  quickTools?: readonly ApplicationQuickTool[];
  children: ReactNode;
  insetClassName?: string;
  contentClassName?: string;
}

/**
 * Keeps router scroll restoration inside the page-content area. Absolute form
 * inputs must remain contained there so they cannot displace the outer frame.
 * Navigation and permissions remain app-owned.
 */
export function ApplicationShell({
  sidebar,
  header,
  footer = <ApplicationFooter />,
  quickTools,
  children,
  insetClassName,
  contentClassName,
  className,
  ...providerProps
}: ApplicationShellProps) {
  return (
    <SidebarProvider
      {...providerProps}
      className={cn("h-svh min-h-0 overflow-clip", className)}
    >
      {sidebar}
      <SidebarInset className={cn("min-h-0 min-w-0", insetClassName)}>
        {header}
        <div
          className={cn(
            "relative flex min-h-0 flex-1",
            quickTools?.length && "pb-16 md:pb-0",
          )}
        >
          <div
            className={cn(
              "relative flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto overscroll-y-contain",
              contentClassName,
            )}
          >
            {children}
            <div className="mt-auto md:hidden">{footer}</div>
          </div>
          <ApplicationQuickTools tools={quickTools} />
        </div>
        <div className="hidden md:contents">{footer}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}

export function ApplicationSidebarFrame({
  brand,
  children,
  footer,
  headerClassName,
  contentClassName,
  footerClassName,
  collapsible = "icon",
  className,
  ...props
}: ApplicationSidebarFrameProps) {
  return (
    <Sidebar
      collapsible={collapsible}
      className={cn("border-border", className)}
      {...props}
    >
      <SidebarHeader
        className={cn(
          "h-[var(--application-header-height)] shrink-0 justify-center border-b border-border px-2 py-0",
          headerClassName,
        )}
      >
        <div className="flex items-center gap-1">
          <div className="group/application-brand relative min-w-0 flex-1">
            <ApplicationBrandHeader brand={brand} />
            <ApplicationSidebarExpandButton />
          </div>
          <ApplicationSidebarCollapseButton />
        </div>
      </SidebarHeader>
      <SidebarContent className={contentClassName}>{children}</SidebarContent>
      {footer != null && (
        <SidebarFooter
          className={cn(
            "h-[var(--application-footer-height)] shrink-0 justify-center border-t border-border px-2 py-1.5",
            footerClassName,
          )}
        >
          {footer}
        </SidebarFooter>
      )}
      <SidebarRail />
    </Sidebar>
  );
}

export function ApplicationSidebarSection({
  section,
}: {
  section: ApplicationNavigationSection;
}) {
  return (
    <SidebarGroup>
      <SidebarGroupLabel>{section.label}</SidebarGroupLabel>
      <SidebarGroupContent>
        <ApplicationSidebarMenu items={section.items} />
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

export function ApplicationSidebarMenu({
  items,
}: {
  items: ApplicationNavigationItem[];
}) {
  return <ApplicationNavigationTree items={items} />;
}

function closeNestedMobileSidebar(
  isMobile: boolean,
  setOpenMobile: (open: boolean) => void,
) {
  if (isMobile) setOpenMobile(false);
}

function ApplicationNavigationNode({
  item,
  nested = false,
}: {
  item: ApplicationNavigationItem;
  nested?: boolean;
}) {
  const { isMobile, setOpenMobile } = useSidebar();
  const hasChildren = Boolean(item.children?.length);

  if (hasChildren) {
    const childIsActive =
      item.children?.some((child) => child.isActive) ?? false;
    return (
      <Collapsible
        asChild
        defaultOpen={item.defaultOpen || childIsActive}
        className="group/collapsible"
      >
        <SidebarMenuItem>
          <CollapsibleTrigger asChild>
            <SidebarMenuButton
              isActive={item.isActive}
              tooltip={item.label}
              className={nested ? "text-sm" : undefined}
            >
              <item.icon className={item.iconClassName} />
              <span>{item.label}</span>
              <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
            </SidebarMenuButton>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <SidebarMenuSub>
              {item.children?.map((child) => (
                <ApplicationNavigationNode key={child.id} item={child} nested />
              ))}
            </SidebarMenuSub>
          </CollapsibleContent>
        </SidebarMenuItem>
      </Collapsible>
    );
  }

  const content = (
    <>
      <item.icon className={item.iconClassName} />
      <span>{item.label}</span>
    </>
  );
  const handleSelect: MouseEventHandler<HTMLAnchorElement> = (event) => {
    item.onSelect?.(event);
    closeNestedMobileSidebar(isMobile, setOpenMobile);
  };

  if (nested) {
    return (
      <SidebarMenuSubItem>
        <SidebarMenuSubButton asChild isActive={item.isActive}>
          {item.external ? (
            <a href={item.href} onClick={handleSelect}>
              {content}
            </a>
          ) : (
            <Link href={item.href ?? "#"} onClick={handleSelect}>
              {content}
            </Link>
          )}
        </SidebarMenuSubButton>
      </SidebarMenuSubItem>
    );
  }

  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={item.isActive} tooltip={item.label}>
        {item.external ? (
          <a href={item.href} onClick={handleSelect}>
            {content}
          </a>
        ) : (
          <Link href={item.href ?? "#"} onClick={handleSelect}>
            {content}
          </Link>
        )}
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

/** Recursive navigation presentation for flat and nested app-owned trees. */
export function ApplicationNavigationTree({
  items,
}: {
  items: ApplicationNavigationItem[];
}) {
  return (
    <SidebarMenu>
      {items.map((item) => (
        <ApplicationNavigationNode key={item.id} item={item} />
      ))}
    </SidebarMenu>
  );
}

export {
  ApplicationHeader,
  BreadcrumbTrail,
  type BreadcrumbTrailItem,
} from "./application-header";
