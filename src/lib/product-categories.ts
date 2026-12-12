/**
 * Product categories are free text on every product (`donuts.category`), so the
 * products themselves are the single source of truth. The options are built
 * only from categories that are actually used; deleting a category from all its
 * products therefore removes it from every form as well.
 */
export function buildCategoryOptions(
  existing: Iterable<string | null | undefined>,
): string[] {
  const seen = new Set<string>();
  const options: string[] = [];

  for (const value of existing) {
    const category = typeof value === "string" ? value.trim() : "";
    if (!category || seen.has(category)) continue;
    seen.add(category);
    options.push(category);
  }

  return options;
}
