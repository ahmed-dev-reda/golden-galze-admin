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
  return {};
}
