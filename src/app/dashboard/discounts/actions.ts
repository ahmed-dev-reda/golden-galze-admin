"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/auth/admin";
import {
  isMissingDiscountCodesTable,
  mapDiscountCodeRow,
  type DiscountCode,
  type DiscountCodeRow,
} from "@/lib/discount-codes";
import { createClient } from "@/lib/supabase/server";
import {
  discountCodeFormSchema,
  discountCodeIdSchema,
  type DiscountCodeFormValues,
} from "@/lib/validations/discount-code";
import { firstZodError } from "@/lib/validations/utils";

type DiscountActionResult = { error?: string };
export type CreateDiscountCodeResult =
  | { error: string }
  | { code: DiscountCode };

const saveDiscountErrorMessage =
  "تعذر حفظ كود الخصم، يرجى المحاولة مرة أخرى.";
const missingTableMessage =
  "جدول أكواد الخصم لسه مش موجود في قاعدة البيانات. شغّل ملف الـ SQL المرفق (إضافة جدول discount_codes) ثم حاول تاني.";
const invalidDiscountMessage = "يرجى التحقق من بيانات كود الخصم.";

export async function createDiscountCode(
  values: DiscountCodeFormValues,
): Promise<CreateDiscountCodeResult> {
  await requireAdmin();

  const parsed = discountCodeFormSchema.safeParse(values);
  if (!parsed.success) {
    return { error: firstZodError(parsed.error) };
  }
  const data = parsed.data;

  const row = {
    code: data.code.toUpperCase(),
    discount_type: data.type,
    discount_value:
      data.type === "free_shipping" ? null : Number(data.value),
    min_cart_value: data.minCartValue ? Number(data.minCartValue) : 0,
    max_discount:
      data.type === "free_shipping" || !data.maxDiscount
        ? null
        : Number(data.maxDiscount),
    is_active: true,
  };

  const supabase = await createClient();
  try {
    const { data: saved, error } = await supabase
      .from("discount_codes")
      .insert(row)
      .select("*")
      .single();

    if (error) {
      if (isMissingDiscountCodesTable(error)) {
        console.error("The discount_codes table is missing.", error);
        return { error: missingTableMessage };
      }
      if (error.code === "23505") {
        return { error: "الكود ده مستخدم بالفعل. جرّب كود تاني." };
      }
      console.error("Unable to create discount code.", error);
      return { error: saveDiscountErrorMessage };
    }
    if (!saved) {
      console.error("Unable to create discount code: no row was returned.");
      return { error: saveDiscountErrorMessage };
    }

    revalidatePath("/dashboard/discounts");
    return {
      code: mapDiscountCodeRow(saved as unknown as DiscountCodeRow),
    };
  } catch (error) {
    console.error("Unable to create discount code.", error);
    return { error: saveDiscountErrorMessage };
  }
}

export async function setDiscountCodeActive(
  id: string,
  isActive: boolean,
): Promise<DiscountActionResult> {
  await requireAdmin();

  const parsedId = discountCodeIdSchema.safeParse(id);
  if (!parsedId.success) {
    return { error: firstZodError(parsedId.error) };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("discount_codes")
    .update({ is_active: isActive })
    .eq("id", parsedId.data);

  if (error) {
    if (isMissingDiscountCodesTable(error)) {
      return { error: missingTableMessage };
    }
    console.error("Unable to update discount code status.", error);
    return { error: "تعذر تحديث حالة الكود، يرجى المحاولة مرة أخرى." };
  }

  revalidatePath("/dashboard/discounts");
  return {};
}

export async function deleteDiscountCode(
  id: string,
): Promise<DiscountActionResult> {
  await requireAdmin();

  const parsedId = discountCodeIdSchema.safeParse(id);
  if (!parsedId.success) {
    return { error: invalidDiscountMessage };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("discount_codes")
    .delete()
    .eq("id", parsedId.data);

  if (error) {
    if (isMissingDiscountCodesTable(error)) {
      return { error: missingTableMessage };
    }
    console.error("Unable to delete discount code.", error);
    return { error: "تعذر حذف كود الخصم، يرجى المحاولة مرة أخرى." };
  }

  revalidatePath("/dashboard/discounts");
  return {};
}
