"use server";

import { revalidatePath, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";
import { hasPaymentProof, paymentMethodOf } from "@/lib/order-format";

const ORDER_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function updateOrderStatus(
  orderId: string,
  nextStatus: string,
): Promise<{ success?: true; error?: string }> {
  await requireAdmin();

  const status = nextStatus.trim().toUpperCase();
  if (!ORDER_ID_PATTERN.test(orderId)) {
    return { error: "رقم الطلب غير صالح." };
  }
  // Accept the actual stored values instead of assuming a fixed enum.
  if (!/^[A-Z_]{2,40}$/.test(status)) {
    return { error: "حالة الطلب غير صالحة." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("orders")
    .update({ status })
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

  const { error } = await supabase
    .from("orders")
    .update({ payment_status: "VERIFIED" })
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
