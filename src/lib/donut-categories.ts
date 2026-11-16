export const DONUT_CATEGORIES = ["دونات محشي", "ميني دونات"] as const;

export type DonutCategory = (typeof DONUT_CATEGORIES)[number];

export function isDonutCategory(value: string): value is DonutCategory {
  return DONUT_CATEGORIES.some((category) => category === value);
}
