export const DISCOUNT_TYPES = [
  "fixed",
  "percentage",
  "free_shipping",
] as const;

export type DiscountType = (typeof DISCOUNT_TYPES)[number];

export const DISCOUNT_TYPE_LABELS: Record<DiscountType, string> = {
  fixed: "خصم مبلغ",
  percentage: "خصم نسبة مئوية",
  free_shipping: "توصيل مجاني",
};

export const DISCOUNT_TYPE_DESCRIPTIONS: Record<DiscountType, string> = {
  fixed: "خصم مبلغ ثابت بالجنيه من إجمالي السلة.",
  percentage: "خصم نسبة من إجمالي السلة، مع حد أقصى اختياري.",
  free_shipping: "إلغاء رسوم التوصيل عند استخدام الكود.",
};

export type DiscountCode = {
  id: string;
  code: string;
  discount_type: DiscountType;
  /** Fixed amount or percentage; null for free shipping. */
  discount_value: number | null;
  /** Minimum cart total required to use the code; 0 means no minimum. */
  min_cart_value: number;
  /** Optional cap for the discount value; null means no cap. */
  max_discount: number | null;
  is_active: boolean;
  created_at: string;
};

export type DiscountCodeRow = {
  id: string;
  code: string;
  discount_type: DiscountType;
  discount_value: number | string | null;
  min_cart_value: number | string | null;
  max_discount: number | string | null;
  is_active: boolean;
  created_at: string;
};

function numericOrNull(value: number | string | null) {
  if (value === null) return null;
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function mapDiscountCodeRow(row: DiscountCodeRow): DiscountCode {
  return {
    id: row.id,
    code: row.code,
    discount_type: row.discount_type,
    discount_value: numericOrNull(row.discount_value),
    min_cart_value: numericOrNull(row.min_cart_value) ?? 0,
    max_discount: numericOrNull(row.max_discount),
    is_active: row.is_active,
    created_at: row.created_at,
  };
}

/** True when the discount_codes migration has not been applied yet. */
export function isMissingDiscountCodesTable(
  error:
    | {
        code?: string;
        message?: string;
        details?: string;
        hint?: string;
      }
    | null,
) {
  if (!error) return false;
  const text = [error.code, error.message, error.details, error.hint]
    .filter(Boolean)
    .join(" ");
  return (
    /discount_codes/i.test(text) &&
    /(does not exist|schema cache|could not find|42P01|PGRST205)/i.test(text)
  );
}
