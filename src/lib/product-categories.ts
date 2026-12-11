/**
 * Categories the admin can pick from. The list is only a set of suggestions:
 * products may use any category name, including ones added from the forms.
 */
export const PRODUCT_CATEGORY_SUGGESTIONS = ["دونات محشي", "ميني دونات"] as const;

/**
 * Builds the category options for a form from the suggestions plus every
 * category already used by a product, without duplicates or empty values.
 */
export function buildCategoryOptions(
  existing: Iterable<string | null | undefined>,
): string[] {
  const seen = new Set<string>();
  const options: string[] = [];

  for (const value of [...PRODUCT_CATEGORY_SUGGESTIONS, ...existing]) {
    const category = typeof value === "string" ? value.trim() : "";
    if (!category || seen.has(category)) continue;
    seen.add(category);
    options.push(category);
  }

  return options;
}
