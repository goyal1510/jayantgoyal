"use client";
import { Label } from "@jayantgoyal/web-ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@jayantgoyal/web-ui/select";
import { activeCategory } from "@/lib/finance/categories";
import type { FinanceCategory } from "@/lib/finance/types";
import { ItemIcon } from "@/components/workspace/appearance-picker";
/** Each level allows recording against the parent or continuing into its children. */
export function CategoryPicker({
  categories,
  value,
  onChange,
  disabled,
}: {
  categories: FinanceCategory[];
  value: string;
  onChange: (id: string) => void;
  disabled: boolean;
}) {
  const active = categories.filter((c) => activeCategory(c, categories));
  const path: FinanceCategory[] = [];
  const visited = new Set<string>();
  let selected = active.find((c) => c.id === value);
  while (selected && !visited.has(selected.id)) {
    visited.add(selected.id);
    path.unshift(selected);
    selected = active.find((c) => c.id === selected!.parent_id);
  }
  const levels: (string | null)[] = [null, ...path.map((c) => c.id)];
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {levels.map((parent, index) => {
        const options = active
          .filter((c) => c.parent_id === parent)
          .sort((a, b) => a.name.localeCompare(b.name));
        if (!options.length) return null;
        const id = `record-category-${index}`;
        return (
          <div key={parent ?? "root"} className="space-y-2">
            <Label htmlFor={id}>
              {index === 0
                ? "Category"
                : index === 1
                  ? "Subcategory (optional)"
                  : `Subcategory level ${index + 1} (optional)`}
            </Label>
            <Select
              value={path[index]?.id ?? "parent"}
              disabled={disabled}
              onValueChange={(id) =>
                onChange(id === "parent" ? (parent ?? "") : id)
              }
            >
              <SelectTrigger id={id} className="h-12 rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="parent">
                  {parent
                    ? `Use ${path[index - 1]?.name}`
                    : "Choose a category"}
                </SelectItem>
                {options.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    <span className="inline-flex items-center gap-2">
                      <ItemIcon icon={c.icon} color={c.color} />
                      {c.name}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        );
      })}
    </div>
  );
}
