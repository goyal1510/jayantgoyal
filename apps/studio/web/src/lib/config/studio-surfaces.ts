import {
  Boxes,
  Wallet,
  FileText,
  FolderOpen,
  Gamepad2,
  LayoutGrid,
  MessageSquare,
  Table2,
  User,
  Wrench,
  type LucideIcon,
} from "lucide-react";

import { PORTFOLIO_URL, portfolioUrl } from "@/lib/platform/urls";

type StudioSurfaceSection =
  | "discover"
  | "workspace"
  | "experiment"
  | "external"
  | "catalog";

type StudioSurfaceDefinition = {
  id: string;
  name: string;
  navLabel: string;
  href: string;
  icon: LucideIcon;
  color: string;
  section: StudioSurfaceSection;
  isPublic: boolean;
  external: boolean;
  searchKeywords: readonly string[];
};

export const STUDIO_SURFACES = {
  spreadsheet: {
    id: "spreadsheet",
    name: "Spreadsheet",
    navLabel: "Spreadsheets",
    href: "/spreadsheet",
    icon: Table2,
    color: "text-emerald-600 dark:text-emerald-400",
    section: "workspace",
    isPublic: false,
    external: false,
    searchKeywords: ["spreadsheet", "sheets", "workbook", "formulas", "excel"],
  },
  "studio-home": {
    id: "studio-home",
    name: "Studio",
    navLabel: "Home",
    href: "/",
    icon: LayoutGrid,
    color: "text-blue-600 dark:text-blue-400",
    section: "discover",
    isPublic: true,
    external: false,
    searchKeywords: ["home", "studio"],
  },
  "studio-products": {
    id: "studio-products",
    name: "Products",
    navLabel: "Products",
    href: "/products",
    icon: Boxes,
    color: "text-violet-500 dark:text-violet-400",
    section: "discover",
    isPublic: true,
    external: false,
    searchKeywords: ["products", "catalog", "apps"],
  },
  "tech-tools": {
    id: "tech-tools",
    name: "Tech Tools",
    navLabel: "Tech Tools",
    href: "/tools",
    icon: Wrench,
    color: "text-orange-500 dark:text-orange-400",
    section: "discover",
    isPublic: true,
    external: false,
    searchKeywords: ["tools", "utilities", "developer tools"],
  },
  "expense-tracker": {
    id: "expense-tracker",
    name: "Expense Tracker",
    navLabel: "Expense Tracker",
    href: "/expenses",
    icon: Wallet,
    color: "text-amber-500 dark:text-amber-400",
    section: "workspace",
    isPublic: false,
    external: false,
    searchKeywords: ["expenses", "income", "transfers", "accounts", "budgets"],
  },
  "file-manager": {
    id: "file-manager",
    name: "File Manager",
    navLabel: "File Manager",
    href: "/files",
    icon: FolderOpen,
    color: "text-blue-500 dark:text-blue-400",
    section: "workspace",
    isPublic: false,
    external: false,
    searchKeywords: ["files", "folders", "storage"],
  },
  scratchpad: {
    id: "scratchpad",
    name: "Sync Scratchpad",
    navLabel: "Sync Scratchpad",
    href: "/scratchpad",
    icon: MessageSquare,
    color: "text-blue-500 dark:text-blue-400",
    section: "workspace",
    isPublic: false,
    external: false,
    searchKeywords: [
      "scratchpad",
      "sync",
      "notes",
      "snippets",
      "tasks",
      "kanban",
      "boards",
      "links",
    ],
  },
  "game-hub": {
    id: "game-hub",
    name: "Game Hub",
    navLabel: "Game Hub",
    href: "/games",
    icon: Gamepad2,
    color: "text-purple-500 dark:text-purple-400",
    section: "experiment",
    isPublic: false,
    external: false,
    searchKeywords: ["games", "game hub", "play"],
  },
  blog: {
    id: "blog",
    name: "Blog",
    navLabel: "Blog",
    href: portfolioUrl("/blog"),
    icon: FileText,
    color: "text-orange-500 dark:text-orange-400",
    section: "external",
    isPublic: true,
    external: true,
    searchKeywords: ["blog", "articles", "notes"],
  },
  portfolio: {
    id: "portfolio",
    name: "Portfolio",
    navLabel: "Portfolio",
    href: PORTFOLIO_URL,
    icon: User,
    color: "text-emerald-500 dark:text-emerald-400",
    section: "external",
    isPublic: true,
    external: true,
    searchKeywords: ["portfolio", "jayant", "work"],
  },
} as const satisfies Record<string, StudioSurfaceDefinition>;

export type StudioSurfaceId = keyof typeof STUDIO_SURFACES;

export function getStudioSurface(id: StudioSurfaceId) {
  return STUDIO_SURFACES[id];
}
