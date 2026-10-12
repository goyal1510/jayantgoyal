import type { FinanceCategory } from "./types";
/** Produces a breadcrumb while bounding malformed cycles from external data. */
export function categoryPath(
  id: string,
  categories: FinanceCategory[],
): string {
  const names: string[] = [];
  const visited = new Set<string>();
  let current = categories.find((c) => c.id === id);
  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    names.unshift(current.name);
    current = categories.find((c) => c.id === current!.parent_id);
  }
  return names.join(" / ");
}
export function activeCategory(
  category: FinanceCategory,
  categories: FinanceCategory[],
): boolean {
  const visited = new Set<string>();
  let current: FinanceCategory | undefined = category;
  while (current) {
    if (current.archived || visited.has(current.id)) return false;
    visited.add(current.id);
    current = categories.find((c) => c.id === current!.parent_id);
  }
  return true;
}
/** Returns one subtree for filtering transactions without double-counting ancestors. */
export function categorySubtree(
  id: string,
  categories: FinanceCategory[],
): string[] {
  const result = new Set([id]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const c of categories)
      if (c.parent_id && result.has(c.parent_id) && !result.has(c.id)) {
        result.add(c.id);
        changed = true;
      }
  }
  return [...result];
}
