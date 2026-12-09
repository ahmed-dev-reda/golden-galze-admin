"use server";

import { revalidatePath, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth/admin";
import { cairoBusinessDate } from "@/lib/business-date";
import { createClient } from "@/lib/supabase/server";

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
  // RLS can silently affect zero rows without returning an error, so require
  // the updated row back instead of claiming success blindly.
  const { data, error } = await supabase
    .from("orders")
    .update({ status })
    .eq("id", orderId)
    .select("id, status");

  if (error) {
    console.error("Unable to update order status.", error);
    return { error: "تعذر تحديث حالة الطلب، يرجى المحاولة مرة أخرى." };
  }
  if (!data || data.length === 0) {
    console.error("Order status update affected no rows (RLS policy?).", orderId);
    return {
      error:
        "لم يتم تعديل الطلب: صلاحية التعديل على جدول orders غير متاحة (سياسة RLS).",
    };
  }

  updateTag("orders");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/orders");
  revalidatePath(`/dashboard/orders/${orderId}`);
  return { success: true };
}

/**
 * Moves an order to tomorrow or the day after, using the Cairo business date.
 * The stored column is the live `dilivery_date` text date column.
 */
export async function postponeOrderDelivery(
  orderId: string,
  deliveryDate: string,
): Promise<{ success?: true; error?: string }> {
  await requireAdmin();

  if (!ORDER_ID_PATTERN.test(orderId)) {
    return { error: "رقم الطلب غير صالح." };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deliveryDate)) {
    return { error: "تاريخ التسليم غير صالح." };
  }
  if (deliveryDate !== cairoBusinessDate(1) && deliveryDate !== cairoBusinessDate(2)) {
    return { error: "التأجيل متاح ليوم بكرة أو بعد بكرة فقط." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .update({ dilivery_date: deliveryDate })
    .eq("id", orderId)
    .select("id, dilivery_date");

  if (error) {
    console.error("Unable to postpone order delivery.", error);
    return { error: "تعذر تأجيل الطلب، يرجى المحاولة مرة أخرى." };
  }
  if (!data || data.length === 0) {
    console.error("Order postpone affected no rows (RLS policy?).", orderId);
    return {
      error:
        "لم يتم تأجيل الطلب: صلاحية التعديل على جدول orders غير متاحة (سياسة RLS).",
    };
  }

  updateTag("orders");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/orders");
  revalidatePath(`/dashboard/orders/${orderId}`);
  return { success: true };
}
