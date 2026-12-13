"use server";

import { revalidatePath, updateTag } from "next/cache";
import { after } from "next/server";

import { requireAdmin } from "@/lib/auth/admin";
import { addDaysToDate, cairoBusinessDate } from "@/lib/business-date";
import {
  addressOf,
  alternatePhoneOf,
  amountOf,
  customerIdOf,
  customerLocationUrlOf,
  customerNameOf,
  customerPhoneOf,
  deliveryDateOf,
  discountCodeOf,
  isCancelledStatus,
  notesOf,
  numericValue,
  orderNumberOf,
  parseAddressParts,
  paymentMethodOf,
  statusOf,
} from "@/lib/order-format";
import { createClient } from "@/lib/supabase/server";
import { sendTelegramOrderNotification } from "@/lib/telegram";
import {
  orderStatusRequestSchema,
  postponeOrderSchema,
  updateOrderItemsSchema,
} from "@/lib/validations/order";
import { firstZodError } from "@/lib/validations/utils";

export async function updateOrderStatus(
  orderId: string,
  nextStatus: string,
): Promise<{ success?: true; error?: string }> {
  await requireAdmin();

  const parsed = orderStatusRequestSchema.safeParse({
    orderId,
    status: nextStatus,
  });
  if (!parsed.success) {
    return { error: firstZodError(parsed.error) };
  }

  const supabase = await createClient();
  // RLS can silently affect zero rows without returning an error, so require
  // the updated row back instead of claiming success blindly.
  const { data, error } = await supabase
    .from("orders")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.orderId)
    .select("id, status");

  if (error) {
    console.error("Unable to update order status.", error);
    return { error: "تعذر تحديث حالة الطلب، يرجى المحاولة مرة أخرى." };
  }
  if (!data || data.length === 0) {
    console.error(
      "Order status update affected no rows (RLS policy?).",
      parsed.data.orderId,
    );
    return {
      error:
        "لم يتم تعديل الطلب: صلاحية التعديل على جدول orders غير متاحة (سياسة RLS).",
    };
  }

  updateTag("orders");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/orders");
  revalidatePath(`/dashboard/orders/${parsed.data.orderId}`);
  return { success: true };
}

/**
 * Moves an order to one of the three days that follow its current delivery
 * date. The stored column is the live `dilivery_date` text date column.
 */
export async function postponeOrderDelivery(
  orderId: string,
  deliveryDate: string,
): Promise<{ success?: true; error?: string; deliveryDate?: string }> {
  await requireAdmin();

  const parsed = postponeOrderSchema.safeParse({ orderId, deliveryDate });
  if (!parsed.success) {
    return { error: firstZodError(parsed.error) };
  }

  const supabase = await createClient();
  const { data: existingOrder, error: readError } = await supabase
    .from("orders")
    .select("id, dilivery_date")
    .eq("id", parsed.data.orderId)
    .maybeSingle();

  if (readError) {
    console.error("Unable to read order delivery date.", readError);
    return { error: "تعذر تأجيل الطلب، يرجى المحاولة مرة أخرى." };
  }
  if (!existingOrder) {
    return { error: "الطلب غير موجود." };
  }

  const currentDate = deliveryDateOf(
    existingOrder as Record<string, unknown>,
  );
  if (!currentDate) {
    return { error: "لا يمكن تأجيل طلب من غير تاريخ تسليم محدد." };
  }

  const allowedDates = new Set([
    addDaysToDate(currentDate, 1),
    addDaysToDate(currentDate, 2),
    addDaysToDate(currentDate, 3),
  ]);
  if (!allowedDates.has(parsed.data.deliveryDate)) {
    return {
      error: "التأجيل متاح خلال التلات أيام اللي بعد تاريخ التسليم فقط.",
    };
  }

  const { data, error } = await supabase
    .from("orders")
    .update({ dilivery_date: parsed.data.deliveryDate })
    .eq("id", parsed.data.orderId)
    .select("id, dilivery_date");

  if (error) {
    console.error("Unable to postpone order delivery.", error);
    return { error: "تعذر تأجيل الطلب، يرجى المحاولة مرة أخرى." };
  }
  if (!data || data.length === 0) {
    console.error(
      "Order postpone affected no rows (RLS policy?).",
      parsed.data.orderId,
    );
    return {
      error:
        "لم يتم تأجيل الطلب: صلاحية التعديل على جدول orders غير متاحة (سياسة RLS).",
    };
  }

  updateTag("orders");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/orders");
  revalidatePath(`/dashboard/orders/${parsed.data.orderId}`);
  return { success: true, deliveryDate: parsed.data.deliveryDate };
}

type RawRow = Record<string, unknown>;
type SupabaseClient = Awaited<ReturnType<typeof createClient>>;
type ItemProductColumn = "product_id" | "donut_id";
type ExistingOrderItem = { quantity: number; unitPrice: number };

const ORDER_ITEMS_RLS_MESSAGE =
  "لم يتم حفظ التعديل: صلاحية التعديل على أصناف الطلب غير متاحة (سياسة RLS).";
const ORDER_TOTALS_RLS_MESSAGE =
  "تم حفظ المنتجات لكن تعذر تحديث إجمالي الطلب. راجع الصلاحيات أو حاول مرة أخرى.";

function detectItemProductColumn(row: RawRow): ItemProductColumn | null {
  if (typeof row.product_id === "string" && row.product_id) return "product_id";
  if (typeof row.donut_id === "string" && row.donut_id) return "donut_id";
  return null;
}

function itemProductId(row: RawRow, column: ItemProductColumn): string {
  const value = row[column];
  return typeof value === "string" ? value : "";
}

/** The storefront price rule: a valid discount beats the actual price. */
function effectiveProductPrice(product: RawRow): number {
  const price = numericValue(product.price) ?? 0;
  const discount = numericValue(product.discount_price);
  return discount !== null && discount > 0 && discount < price
    ? discount
    : price;
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * The stored customer address keeps the region and the detailed address in one
 * text column. Telegram shows them as separate fields like the storefront does.
 */
function splitTelegramAddress(address: string): {
  city: string;
  address: string;
} {
  const parts = parseAddressParts(address);
  const region = parts.find(
    (part) => part.label === "المنطقة" || part.label === "المحافظة",
  );
  const city = region?.value ?? parts[0]?.value ?? "";
  const detail = parts
    .filter((part) => part !== region)
    .map((part) => (part.label ? `${part.label}: ${part.value}` : part.value))
    .join(" — ");
  return { city, address: detail };
}

/** `"<value>"` or `undefined` so the notification drops empty placeholders. */
function optionalText(value: string | null | undefined): string | undefined {
  const text = value?.trim();
  return !text || text === "—" ? undefined : text;
}

async function revertStockChanges(
  supabase: SupabaseClient,
  changes: Array<{ id: string; previous: number }>,
) {
  for (const change of [...changes].reverse()) {
    await supabase
      .from("donuts")
      .update({ today_stock: change.previous })
      .eq("id", change.id);
  }
}

/**
 * Edits an order's products and quantities from the admin dashboard and keeps
 * `orders.subtotal` / `orders.total` in sync. Same-day orders also move the
 * remaining `today_stock` by the quantity difference, because the storefront
 * RPC deducted the original quantities when the order was created.
 */
export async function updateOrderItems(
  orderId: string,
  items: Array<{ productId: string; quantity: number }>,
): Promise<{ success?: true; error?: string; warning?: string }> {
  await requireAdmin();

  const parsed = updateOrderItemsSchema.safeParse({ orderId, items });
  if (!parsed.success) {
    return { error: firstZodError(parsed.error) };
  }
  const values = parsed.data;

  const supabase = await createClient();

  const { data: orderData, error: orderError } = await supabase
    .from("orders")
    .select("*")
    .eq("id", values.orderId)
    .maybeSingle();
  if (orderError) {
    console.error("Unable to read order before editing items.", orderError);
    return { error: "تعذر قراءة الطلب، يرجى المحاولة مرة أخرى." };
  }
  if (!orderData) {
    return { error: "الطلب غير موجود." };
  }

  const order = orderData as unknown as RawRow;
  const status = statusOf(order).trim().toUpperCase();
  if (isCancelledStatus(status) || status === "DELIVERED") {
    return { error: "لا يمكن تعديل منتجات طلب تم توصيله أو إلغاؤه." };
  }

  const { data: itemData, error: itemsError } = await supabase
    .from("order_items")
    .select("*")
    .eq("order_id", values.orderId);
  if (itemsError) {
    console.error("Unable to read order items before editing.", itemsError);
    return { error: "تعذر قراءة منتجات الطلب، يرجى المحاولة مرة أخرى." };
  }

  const existingRows = (itemData ?? []) as unknown as RawRow[];

  let productColumn: ItemProductColumn | null = null;
  for (const row of existingRows) {
    productColumn = detectItemProductColumn(row);
    if (productColumn) break;
  }
  if (existingRows.length > 0 && !productColumn) {
    return { error: "تعذر تحديد طريقة ربط أصناف الطلب بالمنتجات." };
  }
  if (!productColumn) {
    // A brand-new order can have no items yet. Read any row to learn which
    // product reference column this database uses.
    const { data: sampleRows } = await supabase
      .from("order_items")
      .select("*")
      .limit(1);
    const sample = (sampleRows?.[0] ?? null) as RawRow | null;
    productColumn = sample ? detectItemProductColumn(sample) : null;
  }
  // Default to the documented live column; the insert retries with `donut_id`
  // if the database reports that `product_id` does not exist.
  productColumn = productColumn ?? "product_id";

  const existing = new Map<string, ExistingOrderItem>();
  for (const row of existingRows) {
    const productId = itemProductId(row, productColumn);
    if (!productId) {
      return {
        error:
          "الطلب فيه صنف غير معروف. احذفه من قاعدة البيانات أو راجع بيانات المنتجات أولًا.",
      };
    }
    if (existing.has(productId)) {
      return {
        error:
          "الطلب فيه نفس المنتج مسجل أكثر من مرة. راجع بيانات الطلب في قاعدة البيانات أولًا.",
      };
    }
    existing.set(productId, {
      quantity: numericValue(row.quantity) ?? 0,
      unitPrice: numericValue(row.unit_price) ?? 0,
    });
  }

  const requestedIds = values.items.map((item) => item.productId);
  const productIdsToRead = Array.from(
    new Set([...requestedIds, ...existing.keys()]),
  );
  const { data: productData, error: productsError } = await supabase
    .from("donuts")
    .select("id, name, price, discount_price, today_stock")
    .in("id", productIdsToRead);
  if (productsError) {
    console.error("Unable to read products while editing order items.", productsError);
    return { error: "تعذر قراءة المنتجات، يرجى المحاولة مرة أخرى." };
  }

  const products = new Map<string, RawRow>();
  for (const row of (productData ?? []) as unknown as RawRow[]) {
    if (typeof row.id === "string") products.set(row.id, row);
  }

  for (const item of values.items) {
    if (!products.has(item.productId) && !existing.has(item.productId)) {
      return {
        error:
          "أحد المنتجات المختارة لم يعد موجودًا. احذفه أو اختر منتجًا آخر.",
      };
    }
  }

  const requested = new Map(values.items.map((item) => [item.productId, item]));
  const unitPriceFor = (productId: string) => {
    const previous = existing.get(productId);
    if (previous) return previous.unitPrice;
    const product = products.get(productId);
    return product ? effectiveProductPrice(product) : 0;
  };

  // Validate stock before touching anything. The customer-facing RPC deducted
  // the old quantities for same-day orders, so only the difference matters.
  const sameDay = deliveryDateOf(order) === cairoBusinessDate(0);
  const stockChanges: Array<{
    id: string;
    previous: number;
    next: number;
  }> = [];
  if (sameDay) {
    const touchedProductIds = new Set([...existing.keys(), ...requested.keys()]);
    for (const productId of touchedProductIds) {
      const product = products.get(productId);
      if (!product) continue;
      const previousQuantity = existing.get(productId)?.quantity ?? 0;
      const nextQuantity = requested.get(productId)?.quantity ?? 0;
      const delta = nextQuantity - previousQuantity;
      if (delta === 0) continue;

      const available = numericValue(product.today_stock);
      if (delta > 0 && (available === null || available < delta)) {
        const name =
          typeof product.name === "string" ? product.name : "المنتج";
        return {
          error: `الكمية المطلوبة من «${name}» أكبر من المتاح اليوم${
            available === null ? "" : ` (${available})`
          }.`,
        };
      }
      if (available === null) continue;
      stockChanges.push({
        id: productId,
        previous: available,
        next: roundMoney(available - delta),
      });
    }
  }

  const removedIds = [...existing.keys()].filter((id) => !requested.has(id));
  const added = values.items.filter((item) => !existing.has(item.productId));

  // 1) Update kept rows.
  for (const item of values.items) {
    if (!existing.has(item.productId)) continue;
    const { data, error } = await supabase
      .from("order_items")
      .update({
        quantity: item.quantity,
        unit_price: unitPriceFor(item.productId),
      })
      .eq("order_id", values.orderId)
      .eq(productColumn, item.productId)
      .select(productColumn);

    if (error) {
      console.error("Unable to update an order item.", error);
      return { error: ORDER_ITEMS_RLS_MESSAGE };
    }
    if (!data || data.length === 0) {
      return { error: ORDER_ITEMS_RLS_MESSAGE };
    }
  }

  // 2) Remove rows the admin deleted.
  if (removedIds.length > 0) {
    const { data, error } = await supabase
      .from("order_items")
      .delete()
      .eq("order_id", values.orderId)
      .in(productColumn, removedIds)
      .select(productColumn);

    if (error) {
      console.error("Unable to delete order items.", error);
      return { error: ORDER_ITEMS_RLS_MESSAGE };
    }
    if (!data || data.length === 0) {
      return { error: ORDER_ITEMS_RLS_MESSAGE };
    }
  }

  // 3) Insert newly added products.
  if (added.length > 0) {
    const buildRows = (column: ItemProductColumn) =>
      added.map((item) => ({
        order_id: values.orderId,
        [column]: item.productId,
        quantity: item.quantity,
        unit_price: unitPriceFor(item.productId),
      }));

    let { data, error } = await supabase
      .from("order_items")
      .insert(buildRows(productColumn))
      .select(productColumn);

    // The empty-order fallback above can guess `product_id` wrong on very old
    // databases. Retry once with the other known column name.
    if (
      error &&
      productColumn === "product_id" &&
      /product_id/i.test(error.message)
    ) {
      ({ data, error } = await supabase
        .from("order_items")
        .insert(buildRows("donut_id"))
        .select("donut_id"));
    }

    if (error) {
      console.error("Unable to insert order items.", error);
      return { error: ORDER_ITEMS_RLS_MESSAGE };
    }
    if (!data || data.length !== added.length) {
      return { error: ORDER_ITEMS_RLS_MESSAGE };
    }
  }

  // 4) Re-read and compare. RLS can hide zero-row writes behind a success
  // response, so this is the only reliable proof that the edit stuck.
  const { data: finalRows, error: verifyError } = await supabase
    .from("order_items")
    .select("*")
    .eq("order_id", values.orderId);
  if (verifyError) {
    console.error("Unable to verify the edited order items.", verifyError);
    return { error: "تعذر التحقق من حفظ التعديل، يرجى المحاولة مرة أخرى." };
  }

  const actual = new Map<string, number>();
  for (const row of (finalRows ?? []) as unknown as RawRow[]) {
    const column = detectItemProductColumn(row);
    if (!column) {
      return { error: "تعذر التحقق من حفظ التعديل، يرجى المحاولة مرة أخرى." };
    }
    const productId = itemProductId(row, column);
    if (!productId || actual.has(productId)) {
      return { error: "تعذر التحقق من حفظ التعديل، يرجى المحاولة مرة أخرى." };
    }
    actual.set(productId, numericValue(row.quantity) ?? 0);
  }

  for (const item of values.items) {
    if (actual.get(item.productId) !== item.quantity) {
      return { error: ORDER_ITEMS_RLS_MESSAGE };
    }
  }
  if (actual.size !== values.items.length) {
    return { error: ORDER_ITEMS_RLS_MESSAGE };
  }

  // 5) Keep the order totals aligned with the new rows.
  const subtotal = roundMoney(
    values.items.reduce(
      (sum, item) => sum + item.quantity * unitPriceFor(item.productId),
      0,
    ),
  );
  const deliveryFee = amountOf(order, "dilivery_fee");
  const discountAmount = amountOf(order, "discount_amount");
  const discountCode = discountCodeOf(order);
  const total = roundMoney(
    Math.max(0, subtotal + deliveryFee - discountAmount),
  );

  const { data: updatedOrder, error: totalsError } = await supabase
    .from("orders")
    .update({ subtotal, total })
    .eq("id", values.orderId)
    .select("id");
  if (totalsError) {
    console.error("Unable to update the order totals.", totalsError);
    return { error: ORDER_TOTALS_RLS_MESSAGE };
  }
  if (!updatedOrder || updatedOrder.length === 0) {
    return { error: ORDER_TOTALS_RLS_MESSAGE };
  }

  // 6) Move today's remaining stock by the difference. This runs last so a
  // failed item edit never changes stock. If it fails, undo the partial stock
  // writes and tell the admin the order itself was saved.
  const appliedStockChanges: Array<{ id: string; previous: number }> = [];
  let stockWarning: string | undefined;
  for (const change of stockChanges) {
    const { data, error } = await supabase
      .from("donuts")
      .update({ today_stock: change.next })
      .eq("id", change.id)
      .select("id");

    if (error || !data || data.length === 0) {
      console.error("Unable to adjust today's stock after editing items.", error);
      stockWarning =
        "تم حفظ المنتجات والإجمالي، لكن تعذر تعديل مخزون اليوم. عدّل المخزون من صفحة المنتجات.";
      break;
    }
    appliedStockChanges.push(change);
  }
  if (stockWarning) {
    await revertStockChanges(supabase, appliedStockChanges);
  }

  // 7) Tell the admin chat that the order changed. The payload is built here so
  // the scheduled task does not touch request-scoped Supabase cookies, and any
  // failure is logged without changing the saved result.
  try {
    const customerId = customerIdOf(order);
    let customer: RawRow = {};
    if (customerId) {
      const { data: customerRow, error: customerError } = await supabase
        .from("customers")
        .select("*")
        .eq("id", customerId)
        .maybeSingle();
      if (customerError) {
        console.error("Unable to read the customer for Telegram.", customerError);
      }
      customer = (customerRow as RawRow | null) ?? {};
    }

    const telegramAddress = splitTelegramAddress(addressOf(customer));
    const notification = {
      title: "تم تعديل الطلب",
      orderNumber: orderNumberOf(order) || values.orderId,
      customerName: customerNameOf(customer),
      phone: customerPhoneOf(customer),
      alternatePhone: optionalText(alternatePhoneOf(customer)),
      city: telegramAddress.city,
      address: telegramAddress.address,
      items: values.items.map((item) => {
        const product = products.get(item.productId);
        return {
          name:
            product && typeof product.name === "string"
              ? product.name
              : "منتج محذوف",
          quantity: item.quantity,
        };
      }),
      subtotal,
      deliveryFee,
      total,
      discountCode,
      discountAmount,
      freeShipping:
        discountCode !== null && discountAmount === 0 && deliveryFee === 0,
      paymentMethod: paymentMethodOf(order),
      deliveryDate: deliveryDateOf(order) ?? "",
      orderMode: sameDay ? ("today" as const) : ("preorder" as const),
      locationUrl: customerLocationUrlOf(order),
      notes: optionalText(notesOf(order)),
    };

    after(() => sendTelegramOrderNotification(notification));
  } catch (error) {
    console.error("Unable to prepare the edited order for Telegram.", error);
  }

  updateTag("orders");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/orders");
  revalidatePath(`/dashboard/orders/${values.orderId}`);
  return { success: true, warning: stockWarning };
}
