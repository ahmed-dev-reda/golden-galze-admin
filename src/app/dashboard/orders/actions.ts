"use server";

import { revalidatePath, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth/admin";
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
