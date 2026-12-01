import {
  Users,
  FileText,
  UserRound,
  Briefcase,
  FolderKanban,
  Github,
  Code2,
  Mail,
  LayoutDashboard,
  LineChart,
  BookOpen,
  ShieldCheck,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { PORTFOLIO_WORKSPACE_ROUTES } from "@jayantgoyal/portfolio-contracts";
import type { UserRole } from "@/lib/types";
import { getCanonicalAdminPath } from "./portfolio-route-map";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export interface AdminNavigationDomain {
  id: "portfolio" | "studio" | "system";
  label: "Portfolio" | "Studio" | "Operations";
  homeHref: string | null;
  items: readonly NavItem[];
  roles: readonly UserRole[];
}

const portfolioNavItems: NavItem[] = [
  { label: "Overview", href: "/portfolio", icon: LayoutDashboard },
  { label: "Home", href: PORTFOLIO_WORKSPACE_ROUTES.home, icon: UserRound },
  { label: "About", href: PORTFOLIO_WORKSPACE_ROUTES.about, icon: UserRound },
  { label: "Skills", href: PORTFOLIO_WORKSPACE_ROUTES.skills, icon: Code2 },
  {
    label: "Experience",
    href: PORTFOLIO_WORKSPACE_ROUTES.experience,
    icon: Briefcase,
  },
  {
    label: "GitHub",
    href: PORTFOLIO_WORKSPACE_ROUTES.github_activity,
    icon: Github,
  },
  {
    label: "Analytics",
    href: PORTFOLIO_WORKSPACE_ROUTES.analytics,
    icon: LineChart,
  },
  { label: "Work", href: PORTFOLIO_WORKSPACE_ROUTES.work, icon: FolderKanban },
  {
    label: "Blog",
    href: PORTFOLIO_WORKSPACE_ROUTES.blog,
    icon: BookOpen,
  },
  { label: "Contact", href: PORTFOLIO_WORKSPACE_ROUTES.contact, icon: Mail },
];

const systemNavItems: NavItem[] = [
  { label: "Users", href: "/users", icon: Users },
  { label: "Access Control", href: "/access-control", icon: ShieldCheck },
  { label: "Legal policies", href: "/policies", icon: FileText },
];

export const adminNavigationDomains: readonly AdminNavigationDomain[] = [
  {
    id: "portfolio",
    label: "Portfolio",
    homeHref: "/portfolio",
    items: portfolioNavItems,
    roles: ["viewer", "full_access"],
  },
  {
    id: "studio",
    label: "Studio",
    homeHref: null,
    items: [],
    roles: ["full_access"],
  },
  {
    id: "system",
    label: "Operations",
    homeHref: "/users",
    items: systemNavItems,
    roles: ["viewer", "full_access"],
  },
];

export function getVisibleAdminNavigationDomains(
  role: UserRole,
): readonly AdminNavigationDomain[] {
  return adminNavigationDomains.filter(
    (domain) => domain.roles.includes(role) && domain.items.length > 0,
  );
}

export function isAdminNavigationItemActive(
  pathname: string,
  item: NavItem,
): boolean {
  const canonicalPath = getCanonicalAdminPath(pathname);

  return (
    canonicalPath === item.href ||
    (item.href === "/portfolio/blog" &&
      canonicalPath.startsWith("/portfolio/blog/"))
  );
}

export interface AdminNavigationContext {
  domain: AdminNavigationDomain;
  pageLabel: string | null;
}

export function getAdminNavigationContext(
  pathname: string,
): AdminNavigationContext | null {
  const canonicalPath = getCanonicalAdminPath(pathname);

  for (const domain of adminNavigationDomains) {
    const item = domain.items.find(
      (candidate) =>
        candidate.href === canonicalPath ||
        (candidate.href === "/portfolio/blog" &&
          canonicalPath.startsWith("/portfolio/blog/")),
    );
    if (item) return { domain, pageLabel: item.label };
  }

  return null;
}
