/** Presentation helpers shared by server components and client components. */

export const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "PREPARING",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
] as const;

export const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING: "قيد المراجعة",
  CONFIRMED: "مؤكدة",
  PREPARING: "قيد التحضير",
  READY: "جاهزة",
  OUT_FOR_DELIVERY: "في طريق التوصيل",
  DELIVERED: "تم التوصيل",
  CANCELLED: "ملغاة",
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: "الدفع عند الاستلام",
  instapay: "إنستاباي",
};

export const CURRENCY = "EGP";

export type AdminOrderItem = {
  name: string;
  quantity: number;
  unitPrice: number;
};

/** Serializable row shared by the server data layer and client tables. */
export type AdminOrderRow = {
  id: string;
  createdAt: string;
  fulfillmentDate: string | null;
  orderType: "today" | "preorder" | null;
  isLegacy: boolean;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  hasProof: boolean;
  customerName: string;
  customerPhone: string;
  address: string;
  notes: string;
  total: number;
  items: AdminOrderItem[];
};

export function formatCurrency(value: number | string | null | undefined) {
  return new Intl.NumberFormat("ar-EG", {
    style: "currency",
    currency: CURRENCY,
    maximumFractionDigits: 2,
  }).format(Number(value ?? 0));
}

/** Orders still being worked on. Cancelled and delivered orders are excluded. */
export function isActiveStatus(status: string) {
  return (
    status !== "DELIVERED" &&
    status !== "CANCELLED" &&
    status !== "REJECTED"
  );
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

export function normalizeOrderType(value: unknown): "today" | "preorder" | null {
  if (value === "today" || value === "preorder") return value;
  return null;
}

export function orderTypeOf(row: Record<string, unknown>) {
  return normalizeOrderType(row.order_type);
}

/**
 * Legacy rows have no fulfilment date at all. They must never be treated as
 * today's deliveries, even when an old order_type value exists.
 */
export function isLegacyOrder(row: Record<string, unknown>) {
  return fulfillmentDateOf(row) === null;
}

export function fulfillmentDateOf(row: Record<string, unknown>): string | null {
  const value = row.fulfillment_date;
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)
    ? value.slice(0, 10)
    : null;
}

/** Only a real Cairo business date equal to today counts as a same-day delivery. */
export function isTodayOrder(
  row: Record<string, unknown>,
  businessDate: string,
) {
  return fulfillmentDateOf(row) === businessDate;
}

export function isTomorrowOrder(
  row: Record<string, unknown>,
  tomorrowDate: string,
) {
  return fulfillmentDateOf(row) === tomorrowDate;
}

export type OrderDateGroup = "today" | "tomorrow" | "later" | "old";

/** Mutually exclusive grouping based on the real fulfillment_date column. */
export function orderDateGroup(
  row: Record<string, unknown>,
  businessDate: string,
  tomorrowDate: string,
): OrderDateGroup {
  const date = fulfillmentDateOf(row);
  if (date === null || date < businessDate) return "old";
  if (date === businessDate) return "today";
  if (date === tomorrowDate) return "tomorrow";
  if (date > tomorrowDate) return "later";
  return "old";
}

export function statusOf(row: Record<string, unknown>): string {
  const value = firstString(row, ["status", "order_status"], "PENDING");
  return value.toUpperCase();
}

export function paymentMethodOf(row: Record<string, unknown>): string {
  return firstString(row, ["payment_method"], "cash").toLowerCase();
}

export function hasPaymentProof(row: Record<string, unknown>): boolean {
  const value = row.payment_proof;
  return value === true || value === "true";
}

/**
 * The database stores proof-of-payment as a boolean and has no exposed
 * payment_status column in this project. Never present a preorder receipt as
 * collected revenue: only the admin can confirm an InstaPay transfer.
 */
export function paymentStatusOf(row: Record<string, unknown>): string {
  const explicit = firstString(row, ["payment_status"]);
  if (explicit) return explicit.toUpperCase();

  if (paymentMethodOf(row) === "instapay") {
    return hasPaymentProof(row) ? "PENDING_VERIFICATION" : "AWAITING_PROOF";
  }
  return "ON_DELIVERY";
}

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  VERIFIED: "تم التحقق",
  PAID: "مدفوع",
  PENDING_VERIFICATION: "بانتظار التحقق",
  AWAITING_PROOF: "بانتظار الإيصال",
  ON_DELIVERY: "عند الاستلام",
  REJECTED: "مرفوض",
  REFUNDED: "مسترد",
};

export function customerNameOf(row: Record<string, unknown>): string {
  return firstString(row, ["customer_name", "name", "full_name"], "—");
}

export function customerPhoneOf(row: Record<string, unknown>): string {
  return firstString(row, ["customer_phone", "phone"], "—");
}

export function addressOf(row: Record<string, unknown>): string {
  return firstString(row, ["address", "city"], "—");
}

export function notesOf(row: Record<string, unknown>): string {
  return firstString(row, ["notes"], "—");
}

export function totalOf(row: Record<string, unknown>): number {
  const value = row.total;
  const parsed = typeof value === "number" ? value : Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function createdAtOf(row: Record<string, unknown>): string {
  return firstString(row, ["created_at"], "");
}

export function formatOrderDate(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("ar-EG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

/** Number values coming from a numeric Postgres column may be strings. */
export function numericValue(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}
