"use client";
import { useState } from "react";
import {
  Wallet,
  Landmark,
  CreditCard,
  PiggyBank,
  Banknote,
  Utensils,
  Coffee,
  House,
  Car,
  Train,
  ShoppingBag,
  Heart,
  Briefcase,
  Laptop,
  BookOpen,
  Plane,
  Gift,
  Link,
  Code,
  FileText,
  StickyNote,
  Target,
  Tag,
  Folder,
  type LucideIcon,
} from "lucide-react";
import { SearchField } from "@/components/workspace/search-field";
import { Label } from "@jayantgoyal/web-ui/label";

const icons: Record<string, LucideIcon> = {
  wallet: Wallet,
  bank: Landmark,
  credit: CreditCard,
  savings: PiggyBank,
  cash: Banknote,
  food: Utensils,
  coffee: Coffee,
  home: House,
  car: Car,
  train: Train,
  shopping: ShoppingBag,
  health: Heart,
  work: Briefcase,
  laptop: Laptop,
  book: BookOpen,
  travel: Plane,
  gift: Gift,
  link: Link,
  code: Code,
  file: FileText,
  note: StickyNote,
  target: Target,
  tag: Tag,
  folder: Folder,
};
const colors: Record<string, string> = {
  sage: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
  blue: "bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200",
  lavender:
    "bg-violet-100 text-violet-900 dark:bg-violet-950 dark:text-violet-200",
  rose: "bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200",
  amber: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
};
export function ItemIcon({ icon, color }: { icon: string; color: string }) {
  const Icon = icons[icon] ?? Tag;
  return (
    <span
      aria-hidden="true"
      className={`inline-flex size-9 shrink-0 items-center justify-center rounded-full ${colors[color] ?? colors.sage}`}
    >
      <Icon className="size-4" />
    </span>
  );
}
/** A bounded icon/color vocabulary shared by Studio's owned workspaces. */
export function AppearancePicker({
  initialIcon = "wallet",
  initialColor = "sage",
  showIcons = true,
}: {
  initialIcon?: string;
  initialColor?: string;
  showIcons?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [icon, setIcon] = useState(initialIcon);
  const [color, setColor] = useState(initialColor);
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">
        {showIcons ? "Icon and color" : "Color"}
      </legend>
      <input type="hidden" name="icon" value={icon} />
      <input type="hidden" name="color" value={color} />
      {showIcons && (
        <>
          <Label htmlFor="icon-search" className="sr-only">
            Search icons
          </Label>
          <SearchField
            id="icon-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search icons"
          />
          <div className="flex flex-wrap gap-1">
            {Object.keys(icons)
              .filter((name) => name.includes(query.toLowerCase()))
              .map((name) => (
                <button
                  key={name}
                  type="button"
                  aria-label={name}
                  aria-pressed={icon === name}
                  title={name}
                  onClick={() => setIcon(name)}
                  className={`rounded-full p-1 focus-visible:ring-2 ${icon === name ? "ring-2 ring-ring" : ""}`}
                >
                  <ItemIcon icon={name} color={color} />
                </button>
              ))}
          </div>
        </>
      )}
      <div className="flex flex-wrap gap-2">
        {Object.keys(colors).map((name) => (
          <button
            key={name}
            type="button"
            aria-label={`${name} color`}
            aria-pressed={color === name}
            onClick={() => setColor(name)}
            className={`min-h-11 rounded-full px-3 text-sm ${colors[name]} ${color === name ? "ring-2 ring-ring" : ""}`}
          >
            {name}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
