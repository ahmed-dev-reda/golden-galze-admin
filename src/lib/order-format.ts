/** Presentation helpers shared by server components and client components. */

/** Known values from the storefront flow; unknown values are shown as-is. */
export const ORDER_STATUS_OPTIONS = [
  "PENDING",
  "READY",
  "DELIVERED",
  "CANCELLED",
] as const;

export const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING: "قيد المراجعة",
  READY: "تم التجهيز",
  DELIVERED: "تم التوصيل",
  CANCELLED: "ملغاة",
  CANCELED: "ملغاة",
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: "الدفع عند الاستلام",
  instapay: "إنستاباي",
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  VERIFIED: "تم التحقق",
  PAID: "مدفوع",
  PENDING_VERIFICATION: "بانتظار التحقق",
  REJECTED: "مرفوض",
  REFUNDED: "مسترد",
};

export const CURRENCY = "EGP";

export type AdminOrderItem = {
  /** The referenced `donuts.id`; empty when the stored item is unreadable. */
  productId: string;
  /** Product name for display; falls back to "منتج محذوف". */
  name: string;
  quantity: number;
  unitPrice: number;
};

/**
 * Mirrors the live Supabase `orders` table. Customer fields come from a join
 * on `customer_id`, never from invented columns on the order itself.
 */
/** Raw Supabase columns are kept as-is, plus the joined/derived fields. */

export type AdminOrderRow = {
  // Database fields
  id: string;
  order_number: string;
  created_at: string;
  customer_id: string;
  total: number;
  payment_method: string;
  payment_proof: boolean;
  status: string;
  dilivery_date: string;
  dilivery_fee: number;
  payment_image_url: string | null;
  payment_status: string;
  notes: string;
  subtotal: number;
  discount_code: string | null;
  discount_amount: number;

  // Application fields
  orderNumber: string;
  createdAt: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  alternatePhone: string;
  address: string;
  customerLocationUrl: string | null;
  deliveryDate: string | null;
  dateGroup: OrderDateGroup;
  paymentMethod: string;
  paymentStatus: string;
  hasProof: boolean;
  paymentImageUrl: string | null;
  deliveryFee: number;
  discountCode: string | null;
  discountAmount: number;
  items: AdminOrderItem[];
};

export type OrderDateGroup =
  | "today"
  | "tomorrow"
  | "third"
  | "delivered"
  | "cancelled"
  | "old";

export const DATE_GROUP_LABELS: Record<OrderDateGroup, string> = {
  today: "تسليم اليوم",
  tomorrow: "حجز بكرة",
  third: "اليوم التالت",
  delivered: "اتسلمت",
  cancelled: "ملغاة",
  old: "طلبات عدت / أخرى",
};

export function formatCurrency(value: number | string | null | undefined) {
  return new Intl.NumberFormat("ar-EG", {
    style: "currency",
    currency: CURRENCY,
    maximumFractionDigits: 2,
  }).format(Number(value ?? 0));
}

export function statusLabel(status: string) {
  return ORDER_STATUS_LABELS[status] ?? status ?? "—";
}

const deliveryDayFormatter = new Intl.DateTimeFormat("ar-EG", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

/** Arabic label for a stored `YYYY-MM-DD` date, e.g. "الخميس ١٠ ديسمبر". */
export function deliveryDateLabel(date: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return date;
  const asDate = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
  );
  if (Number.isNaN(asDate.getTime())) return date;
  return deliveryDayFormatter.format(asDate);
}

export function paymentMethodLabel(method: string) {
  return PAYMENT_METHOD_LABELS[method] ?? method ?? "—";
}

export function paymentStatusLabel(status: string) {
  return status ? (PAYMENT_STATUS_LABELS[status] ?? status) : "غير محدد";
}

/** Values outside the known set are not hidden or silently changed. */
export function isActiveStatus(status: string) {
  return status !== "DELIVERED" && !isCancelledStatus(status);
}

function firstString(
  row: Record<string, unknown>,
  keys: string[],
  fallback = "",
): string {
  for (const key of keys) {
    const value = row[key];
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number") return String(value);
  }
  return fallback;
}

const cairoDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Africa/Cairo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Only the real `dilivery_date` text column is used to classify deliveries. */
export function deliveryDateOf(row: Record<string, unknown>): string | null {
  const value = row.dilivery_date;
  if (typeof value !== "string" || !value) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const formatted = cairoDateFormatter.format(date);
  return /^\d{4}-\d{2}-\d{2}$/.test(formatted) ? formatted : null;
}

export function isLegacyOrder(row: Record<string, unknown>) {
  return deliveryDateOf(row) === null;
}

export function isTodayOrder(
  row: Record<string, unknown>,
  businessDate: string,
) {
  return deliveryDateOf(row) === businessDate;
}

export function isTomorrowOrder(
  row: Record<string, unknown>,
  tomorrowDate: string,
) {
  return deliveryDateOf(row) === tomorrowDate;
}

/** Mutually exclusive grouping based on the live `dilivery_date` column. */
export function orderDateGroup(
  row: Record<string, unknown>,
  businessDate: string,
  tomorrowDate: string,
  thirdDate: string,
): OrderDateGroup {
  if (isCancelledStatus(statusOf(row))) return "cancelled";
  if (statusOf(row) === "DELIVERED") return "delivered";
  const date = deliveryDateOf(row);
  if (date === null || date < businessDate) return "old";
  if (date === businessDate) return "today";
  if (date === tomorrowDate) return "tomorrow";
  if (date === thirdDate) return "third";
  // Anything beyond the third day is kept in the last group, never dropped.
  return "old";
}

/** The stored value can be either spelling; both mean a cancelled order. */
export function isCancelledStatus(status: string) {
  const normalized = status.trim().toUpperCase();
  return normalized === "CANCELLED" || normalized === "CANCELED";
}

export function statusOf(row: Record<string, unknown>): string {
  return firstString(row, ["status"]);
}

export function paymentMethodOf(row: Record<string, unknown>): string {
  return firstString(row, ["payment_method"]).toLowerCase();
}

export function paymentStatusOf(row: Record<string, unknown>): string {
  return firstString(row, ["payment_status"]);
}

export function hasPaymentProof(row: Record<string, unknown>): boolean {
  return row.payment_proof === true;
}

export function paymentImageUrlOf(row: Record<string, unknown>): string | null {
  const value = row.payment_image_url;
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

/** Customer fields are read from a `customers` row joined by customer_id. */
export function customerNameOf(row: Record<string, unknown>): string {
  return firstString(row, ["name"], "—");
}

export function customerPhoneOf(row: Record<string, unknown>): string {
  return firstString(row, ["phone"], "—");
}

export function alternatePhoneOf(row: Record<string, unknown>): string {
  return firstString(row, ["alternate_phone"], "—");
}

export function addressOf(row: Record<string, unknown>): string {
  return firstString(row, ["address"], "—");
}

export type AddressPart = {
  label: string;
  value: string;
};

const addressLabelPattern =
  /^(العنوان التفصيلي|العنوان|المنطقة|الشارع|العمارة|رقم العمارة|المبنى|الدور|الشقة|علامة مميزة)\s*:\s*(.*)$/;

function splitAddressLine(line: string): AddressPart | null {
  const match = addressLabelPattern.exec(line.trim());
  if (!match) return null;
  return { label: match[1].trim(), value: match[2].trim() };
}

/**
 * Turns the stored customer address into labeled rows.
 * Handles the current `العنوان: الشارع: ...` wrapper, the older
 * `العنوان: المنطقة: ...` format, and plain unlabeled legacy text.
 */
export function parseAddressParts(address: string): AddressPart[] {
  const text = address.trim();
  if (!text || text === "—") return [];

  const parts: AddressPart[] = [];
  const seen = new Set<string>();

  const push = (label: string, value: string) => {
    const cleanValue = value.trim();
    if (!cleanValue) return;
    const key = `${label}:${cleanValue}`;
    if (seen.has(key)) return;
    seen.add(key);
    parts.push({ label, value: cleanValue });
  };

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;

    const outer = splitAddressLine(line);
    if (!outer) {
      push("", line);
      continue;
    }

    // The RPC wraps the details under "العنوان:". Unwrap a nested label so
    // each part gets its own row instead of showing "العنوان: الشارع: ...".
    if (outer.label === "العنوان" && outer.value) {
      const nested = splitAddressLine(outer.value);
      if (nested && nested.label !== "العنوان") {
        push(nested.label, nested.value);
        continue;
      }
    }

    push(outer.label, outer.value);
  }

  return parts;
}

const googleMapsUrlPattern =
  /^https:\/\/www\.google\.com\/maps\?q=(-?\d{1,3}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)$/;

/**
 * Only a valid Google Maps coordinates link is rendered as a link.
 * Anything else is treated as "not provided" to avoid unsafe href values.
 */
export function customerLocationUrlOf(
  row: Record<string, unknown>,
): string | null {
  const value = row.customer_location_url;
  if (typeof value !== "string") return null;

  const match = googleMapsUrlPattern.exec(value.trim());
  if (!match) return null;

  const latitude = Number(match[1]);
  const longitude = Number(match[2]);
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return null;
  }

  return `https://www.google.com/maps?q=${latitude},${longitude}`;
}

export function notesOf(row: Record<string, unknown>): string {
  return firstString(row, ["notes"], "—");
}

/** Uppercase discount code stored on an order, or null when none was used. */
export function discountCodeOf(row: Record<string, unknown>): string | null {
  const value = row.discount_code;
  if (typeof value !== "string" || !value.trim()) return null;
  return value.trim().toUpperCase();
}

export function numericValue(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function amountOf(row: Record<string, unknown>, key: string): number {
  return numericValue(row[key]) ?? 0;
}

export function createdAtOf(row: Record<string, unknown>): string {
  return firstString(row, ["created_at"]);
}

export function orderNumberOf(row: Record<string, unknown>): string {
  return firstString(row, ["order_number"]);
}

export function numericOf(row: Record<string, unknown>, key: string): number {
  return numericValue(row[key]) ?? 0;
}

export function booleanOf(row: Record<string, unknown>, key: string): boolean {
  return row[key] === true;
}

export function customerIdOf(row: Record<string, unknown>): string {
  return firstString(row, ["customer_id"]);
}

export function formatOrderDate(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("ar-EG", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Cairo",
  }).format(date);
}
