/**
 * Storefront delivery areas are stored as flat strings because the public
 * `get_storefront_settings` RPC already returns `deliveryAreas` and
 * `deliveryFees`. To group them by governorate without a migration, each key is
 * stored as "المحافظة — المنطقة" and parsed back by both apps.
 */
export const DELIVERY_AREA_SEPARATOR = " — ";

/** Areas saved before grouping existed have no prefix; they belong here. */
export const DEFAULT_DELIVERY_GOVERNORATE = "الإسكندرية";

export type DeliveryAreaGroup = {
  name: string;
  areas: Array<{ name: string; fee: number }>;
};

/** Builds the flat key stored in `store_settings.delivery_areas`. */
export function composeDeliveryAreaName(
  governorate: string,
  area: string,
): string {
  const governorateName = governorate.trim().replace(/\s+/g, " ");
  const areaName = area.trim().replace(/\s+/g, " ");
  if (!governorateName) return areaName;
  return `${governorateName}${DELIVERY_AREA_SEPARATOR}${areaName}`;
}

/** Splits a stored key back into its governorate and area. */
export function parseDeliveryAreaName(value: string): {
  governorate: string;
  area: string;
} {
  const key = value.trim();
  const separatorIndex = key.indexOf(DELIVERY_AREA_SEPARATOR);
  if (separatorIndex === -1) {
    return { governorate: DEFAULT_DELIVERY_GOVERNORATE, area: key };
  }
  const governorate = key.slice(0, separatorIndex).trim();
  const area = key.slice(separatorIndex + DELIVERY_AREA_SEPARATOR.length).trim();
  return {
    governorate: governorate || DEFAULT_DELIVERY_GOVERNORATE,
    area: area || key,
  };
}

/** Groups the saved flat areas into governorates for the settings form. */
export function groupDeliveryAreas(
  areas: readonly string[],
  fees: Record<string, number>,
  fallbackFee: number,
): DeliveryAreaGroup[] {
  const groups = new Map<string, DeliveryAreaGroup["areas"]>();

  for (const key of areas) {
    const { governorate, area } = parseDeliveryAreaName(key);
    const group = groups.get(governorate) ?? [];
    group.push({ name: area, fee: fees[key] ?? fallbackFee });
    groups.set(governorate, group);
  }

  return [...groups].map(([name, groupAreas]) => ({
    name,
    areas: groupAreas,
  }));
}
