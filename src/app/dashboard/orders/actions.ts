"use server";

import { revalidatePath, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";
import {
  hasPaymentProof,
  ORDER_STATUSES,
  paymentMethodOf,
} from "@/lib/order-format";

const ORDER_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PROOF_FILE_PATTERN = /^[0-9a-f-]{36}\.(png|jpg|webp)$/i;

export async function updateOrderStatus(
  orderId: string,
  nextStatus: string,
): Promise<{ success?: true; error?: string }> {
  await requireAdmin();

  const status = nextStatus.trim().toUpperCase();
  if (!ORDER_ID_PATTERN.test(orderId)) {
    return { error: "رقم الطلب غير صالح." };
  }
  if (!ORDER_STATUSES.includes(status as (typeof ORDER_STATUSES)[number])) {
    return { error: "حالة الطلب غير صالحة." };
  }

  const supabase = await createClient();
  // Never guess a column name: read the row through RLS and only write to a
  // status column that actually exists on it.
  const { data: currentOrder, error: readError } = await supabase
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .maybeSingle();

  if (readError || !currentOrder) {
    console.error("Unable to read order for status update.", readError);
    return { error: "الطلب غير موجود أو غير متاح للتعديل." };
  }

  const row = currentOrder as Record<string, unknown>;
  const statusColumn = ["status", "order_status"].find((column) =>
    Object.prototype.hasOwnProperty.call(row, column),
  );
  if (!statusColumn) {
    return { error: "حالة الطلب غير متاحة للتعديل في قاعدة البيانات الحالية." };
  }

  const { error } = await supabase
    .from("orders")
    .update({ [statusColumn]: status })
    .eq("id", orderId);

  if (error) {
    console.error("Unable to update order status.", error);
    return { error: "تعذر تحديث حالة الطلب، يرجى المحاولة مرة أخرى." };
  }

  updateTag("orders");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/orders");
  revalidatePath(`/dashboard/orders/${orderId}`);
  return { success: true };
}

/** Confirm that an InstaPay receipt was actually checked by the admin. */
export async function verifyOrderPayment(
  orderId: string,
): Promise<{ success?: true; error?: string }> {
  await requireAdmin();

  if (!ORDER_ID_PATTERN.test(orderId)) {
    return { error: "رقم الطلب غير صالح." };
  }

  const supabase = await createClient();
  const { data, error: readError } = await supabase
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .maybeSingle();

  if (readError || !data) {
    console.error("Unable to read order for payment verification.", readError);
    return { error: "الطلب غير موجود أو غير متاح للتحقق." };
  }

  const order = data as Record<string, unknown>;
  if (paymentMethodOf(order) !== "instapay") {
    return { error: "تأكيد الدفع متاح لطلبات إنستاباي فقط." };
  }
  if (!hasPaymentProof(order)) {
    return { error: "لم يتم رفع إثبات التحويل لهذا الطلب بعد." };
  }

  // Only write to columns that are actually present in the database row.
  if (!Object.prototype.hasOwnProperty.call(order, "payment_status")) {
    return {
      error:
        "قاعدة البيانات لا تحتوي على عمود حالة الدفع، لذا لا يمكن تسجيل التحقق بدون تعديل المخطط.",
    };
  }

  const update: Record<string, string> = { payment_status: "VERIFIED" };
  const verifiedAtColumn = ["payment_verified_at", "verified_at"].find((key) =>
    Object.prototype.hasOwnProperty.call(order, key),
  );
  if (verifiedAtColumn) update[verifiedAtColumn] = new Date().toISOString();

  const { error } = await supabase
    .from("orders")
    .update(update)
    .eq("id", orderId);

  if (error) {
    console.error("Unable to verify order payment.", error);
    return { error: "تعذر تأكيد الدفع، يرجى المحاولة مرة أخرى." };
  }

  updateTag("orders");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/orders");
  revalidatePath(`/dashboard/orders/${orderId}`);
  return { success: true };
}

export async function getAdminPaymentProof(orderId: string): Promise<string | null> {
  await requireAdmin();
  if (!ORDER_ID_PATTERN.test(orderId)) return null;

  const supabase = await createClient();
  const { data: order, error: orderError } = await supabase
    .from("orders")
    .select("payment_proof")
    .eq("id", orderId)
    .maybeSingle();
  if (orderError) {
    console.error("Unable to verify admin payment proof access.", orderError);
    throw new Error("تعذر تحميل إثبات التحويل.");
  }
  if (!order?.payment_proof) return null;

  const { data: files, error: listError } = await supabase.storage
    .from("payment_proof")
    .list(orderId, { limit: 10 });
  if (listError) {
    console.error("Unable to list admin payment proof files.", listError);
    throw new Error("تعذر تحميل إثبات التحويل.");
  }
  const file = files?.find(({ name }) => PROOF_FILE_PATTERN.test(name));
  if (!file) return null;

  const { data: image, error: downloadError } = await supabase.storage
    .from("payment_proof")
    .download(`${orderId}/${file.name}`);
  if (downloadError || !image) {
    console.error("Unable to download admin payment proof.", downloadError);
    throw new Error("تعذر تحميل إثبات التحويل.");
  }

  const type = ["image/png", "image/jpeg", "image/webp"].includes(image.type)
    ? image.type
    : file.name.endsWith(".png")
      ? "image/png"
      : file.name.endsWith(".webp")
        ? "image/webp"
        : "image/jpeg";
  const bytes = new Uint8Array(await image.arrayBuffer());
  return `data:${type};base64,${Buffer.from(bytes).toString("base64")}`;
}
