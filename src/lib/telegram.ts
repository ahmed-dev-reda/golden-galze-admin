import "server-only";

const TELEGRAM_API_BASE = "https://api.telegram.org";
const REQUEST_TIMEOUT_MS = 8000;

export type TelegramOrderItem = {
  name: string;
  quantity: number;
};

export type TelegramOrderNotification = {
  /** Message heading, e.g. "تم تعديل الطلب". */
  title?: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  alternatePhone?: string;
  city: string;
  address: string;
  items: TelegramOrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  discountCode?: string | null;
  discountAmount?: number;
  freeShipping?: boolean;
  paymentMethod: string;
  deliveryDate: string;
  /** Same-day stock order or a future preorder. */
  orderMode: "today" | "preorder";
  locationUrl?: string | null;
  notes?: string;
};

/** Escapes every value that Telegram HTML mode would otherwise interpret. */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Collapses customer text to a single line so it cannot break the layout. */
function inline(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function paymentLabel(method: string): string {
  if (method === "cash") return "الدفع عند الاستلام";
  if (method === "instapay") return "انستاباي";
  return method;
}

function orderModeLabel(mode: TelegramOrderNotification["orderMode"]): string {
  return mode === "today" ? "طلب النهاردة" : "حجز لبكرة";
}

/** "2026-12-09" -> "الأربعاء، 9 ديسمبر 2026"; anything else is kept as-is. */
function deliveryDateLabel(value: string): string {
  const date = new Date(`${value}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return inline(value);
  return new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/**
 * Builds the same order message the storefront sends, so the admin sees every
 * field in one familiar layout. The heading changes for edited orders.
 */
export function buildTelegramOrderMessage(
  order: TelegramOrderNotification,
): string {
  const title = escapeHtml(inline(order.title || "طلب جديد"));
  const lines: string[] = [
    `🍩 <b>${title}</b>`,
    `🕒 نوع الطلب: ${orderModeLabel(order.orderMode)}`,
    `🧾 رقم الطلب: <code>${escapeHtml(inline(order.orderNumber))}</code>`,
    `👤 اسم العميل: ${escapeHtml(inline(order.customerName))}`,
    `📞 رقم الهاتف: ${escapeHtml(inline(order.phone))}`,
  ];

  const alternatePhone = order.alternatePhone
    ? inline(order.alternatePhone)
    : "";

  if (alternatePhone) {
    lines.push(`📞 رقم هاتف بديل: ${escapeHtml(alternatePhone)}`);
  }

  const city = order.city.trim();
  if (city) {
    lines.push(`📍 المنطقة: ${escapeHtml(inline(city))}`);
  }

  if (order.address.trim()) {
    lines.push(`🏠 العنوان بالتفصيل: ${escapeHtml(order.address.trim())}`);
  }

  if (order.locationUrl?.trim()) {
    const url = escapeHtml(order.locationUrl.trim());
    lines.push(`🗺️ موقع العميل: ${url}`);
  }

  lines.push("", "🍩 <b>تفاصيل الطلب:</b>");

  for (const item of order.items) {
    lines.push(
      `• ${item.quantity} × ${escapeHtml(inline(item.name) || "صنف")}`,
    );
  }

  lines.push(
    "",
    `💰 المجموع الفرعي: ${order.subtotal}`,
    `🛵 رسوم التوصيل: ${order.deliveryFee}`,
  );

  if (order.freeShipping) {
    lines.push(
      `🎁 توصيل مجاني${order.discountCode ? ` (${escapeHtml(inline(order.discountCode))})` : ""}`,
    );
  } else if ((order.discountAmount ?? 0) > 0) {
    lines.push(
      `🎁 خصم${order.discountCode ? ` (${escapeHtml(inline(order.discountCode))})` : ""}: -${order.discountAmount}`,
    );
  }

  lines.push(
    `✅ الإجمالي: <b>${order.total}</b>`,
    `💳 طريقة الدفع: ${escapeHtml(paymentLabel(order.paymentMethod))}`,
    `📅 موعد التوصيل: ${escapeHtml(deliveryDateLabel(order.deliveryDate))}`,
  );

  const notes = order.notes?.trim();
  if (notes) {
    lines.push(`📝 ملاحظات: ${escapeHtml(notes)}`);
  }

  return lines.join("\n");
}

/**
 * Sends one admin notification. It never throws: failures are ignored so the
 * caller can safely continue with the order result.
 */
export async function sendTelegramOrderNotification(
  order: TelegramOrderNotification,
): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();

  if (!token || !chatId) {
    return;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    await fetch(`${TELEGRAM_API_BASE}/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: buildTelegramOrderMessage(order),
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
      signal: controller.signal,
    });
  } catch {
    // Ignore notification failures so they never affect the order result.
  } finally {
    clearTimeout(timeout);
  }
}
