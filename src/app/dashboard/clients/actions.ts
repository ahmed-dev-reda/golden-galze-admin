"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";
import { customerIdSchema, phoneSchema } from "@/lib/validations/customer";
import { firstZodError } from "@/lib/validations/utils";

type CustomerBlockActionResult = { error?: string };

const blockCustomerSchema = z.object({
  customerId: customerIdSchema,
  isBlocked: z.boolean(),
});

export async function setCustomerBlocked(
  customerId: string,
  isBlocked: boolean,
): Promise<CustomerBlockActionResult> {
  await requireAdmin();

  const parsed = blockCustomerSchema.safeParse({ customerId, isBlocked });
  if (!parsed.success) {
    return { error: firstZodError(parsed.error) };
  }

  const supabase = await createClient();

  try {
    const { data, error } = await supabase
      .from("customers")
      .update({ is_blocked: parsed.data.isBlocked })
      .eq("id", parsed.data.customerId)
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
  revalidatePath(`/dashboard/clients/${parsed.data.customerId}`);
  revalidatePath("/dashboard/clients/blocked");
  return {};
}

export async function blockCustomerByPhone(
  phone: string,
): Promise<CustomerBlockActionResult> {
  await requireAdmin();

  const parsed = phoneSchema.safeParse(phone);
  if (!parsed.success) {
    return { error: firstZodError(parsed.error) };
  }
  const normalizedPhone = parsed.data;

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
