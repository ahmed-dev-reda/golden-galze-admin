"use server";

import { revalidatePath, updateTag } from "next/cache";

import { requireAdmin } from "@/lib/auth/admin";
import { addDaysToDate } from "@/lib/business-date";
import { deliveryDateOf } from "@/lib/order-format";
import { createClient } from "@/lib/supabase/server";
import {
  orderStatusRequestSchema,
  postponeOrderSchema,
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
