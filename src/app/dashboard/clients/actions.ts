"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";

type CustomerBlockActionResult = { error?: string };

export async function setCustomerBlocked(
  customerId: string,
  isBlocked: boolean,
): Promise<CustomerBlockActionResult> {
  await requireAdmin();

  if (
    typeof customerId !== "string" ||
    customerId.length === 0 ||
    customerId.length > 128 ||
    typeof isBlocked !== "boolean"
  ) {
    return { error: "بيانات العميل غير صحيحة." };
  }

  const supabase = await createClient();

  try {
    const { data, error } = await supabase
      .from("customers")
      .update({ is_blocked: isBlocked })
      .eq("id", customerId)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error("Unable to update customer block status.", error);
      return { error: "تعذر تحديث حالة العميل، يرجى المحاولة مرة أخرى." };
    }

    if (!data) {
      return { error: "العميل غير موجود أو غير متاح للتعديل." };
    }
  } catch (error) {
    console.error("Unable to update customer block status.", error);
    return { error: "تعذر تحديث حالة العميل، يرجى المحاولة مرة أخرى." };
  }

  revalidatePath("/dashboard/clients");
  revalidatePath("/dashboard/clients/blocked");
  return {};
}

export async function blockCustomerByPhone(
  phone: string,
): Promise<CustomerBlockActionResult> {
  await requireAdmin();

  const normalizedPhone = typeof phone === "string" ? phone.trim() : "";
  if (!normalizedPhone || normalizedPhone.length > 32) {
    return { error: "يرجى إدخال رقم هاتف صحيح." };
  }

  const supabase = await createClient();
  const { data: customer, error } = await supabase
    .from("customers")
    .select("id, is_blocked")
    .eq("phone", normalizedPhone)
    .maybeSingle();

  if (error) {
    console.error("Unable to find customer by phone.", error);
    return { error: "تعذر البحث عن العميل، يرجى المحاولة مرة أخرى." };
  }

  if (!customer) {
    return { error: "لم يتم العثور على عميل بهذا الرقم." };
  }

  if (customer.is_blocked) {
    return { error: "هذا العميل محظور بالفعل." };
  }

  return setCustomerBlocked(customer.id, true);
}
