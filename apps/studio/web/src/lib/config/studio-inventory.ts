import type { LucideIcon } from "lucide-react";

import { STUDIO_SURFACES } from "@/lib/config/studio-surfaces";
import { GAME_META } from "@/lib/games/config";
import { allTools } from "@/lib/tools/tools";

export const STUDIO_PRODUCT_TYPES = [
  "app",
  "game",
  "tool",
  "experiment",
] as const;

export type StudioProductType = (typeof STUDIO_PRODUCT_TYPES)[number];
type StudioProductAccess = "public" | "account" | "external";
type StudioProductStatus = "available" | "beta";

export type StudioProduct = {
  id: string;
  name: string;
  description: string;
  href: string;
  icon: LucideIcon;
  access: StudioProductAccess;
  type: StudioProductType;
  status: StudioProductStatus;
  capability: string;
  highlights: readonly string[];
  featured: boolean;
};

export const STUDIO_PRODUCTS: readonly StudioProduct[] = [
  {
    id: "spreadsheet",
    name: STUDIO_SURFACES.spreadsheet.name,
    description:
      "Create spreadsheets with formulas, formatting, multiple sheets, and private cloud save.",
    href: STUDIO_SURFACES.spreadsheet.href,
    icon: STUDIO_SURFACES.spreadsheet.icon,
    access: "account",
    type: "app",
    status: "beta",
    capability: "Cloud workbooks",
    highlights: [
      "Formulas and cell formatting",
      "Multiple worksheets",
      "Private save and native backups",
    ],
    featured: true,
  },
  {
    id: "tech-tools",
    name: STUDIO_SURFACES["tech-tools"].name,
    description:
      "Generators, converters, formatters, parsers, validators, and everyday developer utilities.",
    href: STUDIO_SURFACES["tech-tools"].href,
    icon: STUDIO_SURFACES["tech-tools"].icon,
    access: "public",
    type: "tool",
    status: "available",
    capability: `${allTools.length} utilities`,
    highlights: [
      "Generators and converters",
      "Formatters and validators",
      "Text, network, media, and developer utilities",
    ],
    featured: true,
  },
  {
    id: "game-hub",
    name: STUDIO_SURFACES["game-hub"].name,
    description:
      "A collection of single-player and multiplayer games, including Chess, Wordle, and Connect Four.",
    href: STUDIO_SURFACES["game-hub"].href,
    icon: STUDIO_SURFACES["game-hub"].icon,
    access: "account",
    type: "game",
    status: "available",
    capability: `${Object.keys(GAME_META).length} games`,
    highlights: [
      "Single-player and multiplayer modes",
      "Room-based sessions",
      "Chess, Wordle, Connect Four, and more",
    ],
    featured: true,
  },
  {
    id: "expense-tracker",
    name: STUDIO_SURFACES["expense-tracker"].name,
    description:
      "Track expenses, income and transfers across private accounts with nested categories and monthly budgets.",
    href: STUDIO_SURFACES["expense-tracker"].href,
    icon: STUDIO_SURFACES["expense-tracker"].icon,
    access: "account",
    type: "tool",
    status: "available",
    capability: "Personal finance",
    highlights: [
      "Accounts and transfers",
      "Nested income and expense categories",
      "Monthly budgets and preferences",
    ],
    featured: false,
  },
  {
    id: "file-manager",
    name: STUDIO_SURFACES["file-manager"].name,
    description:
      "Organize private files and folders with cloud storage, upload, and recovery workflows.",
    href: STUDIO_SURFACES["file-manager"].href,
    icon: STUDIO_SURFACES["file-manager"].icon,
    access: "account",
    type: "app",
    status: "available",
    capability: "Private storage",
    highlights: [
      "Private file and folder organization",
      "Cloud upload and download",
      "Soft-delete and recovery workflows",
    ],
    featured: false,
  },
  {
    id: "scratchpad",
    name: STUDIO_SURFACES.scratchpad.name,
    description:
      "Organize tasks, notes, code, links, and documents in private Kanban boards.",
    href: STUDIO_SURFACES.scratchpad.href,
    icon: STUDIO_SURFACES.scratchpad.icon,
    access: "account",
    type: "app",
    status: "beta",
    capability: "Realtime",
    highlights: [
      "Custom boards, statuses and groups",
      "Notes, code, links and file attachments",
      "Realtime sync and personal preferences",
    ],
    featured: false,
  },
];

export const FEATURED_STUDIO_PRODUCTS = STUDIO_PRODUCTS.filter(
  (product) => product.featured,
);

export function getStudioProduct(id: string): StudioProduct | undefined {
  return STUDIO_PRODUCTS.find((product) => product.id === id);
}

export function studioProductDetailHref(
  product: Pick<StudioProduct, "id">,
): string {
  return `/products/${product.id}`;
}
