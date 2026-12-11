"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";
import {
  normalizeInstapayLink,
  storeSettingsFormSchema,
  type StoreSettingsFormValues,
} from "@/lib/validations/store-settings";
import { firstZodError } from "@/lib/validations/utils";
import { composeDeliveryAreaName } from "@/lib/delivery-areas";

type SaveStoreSettingsResult = { error?: string; success?: boolean };

export async function saveStoreSettings(
  values: StoreSettingsFormValues,
): Promise<SaveStoreSettingsResult> {
  await requireAdmin();

  const parsed = storeSettingsFormSchema.safeParse(values);
  if (!parsed.success) {
    return { error: firstZodError(parsed.error) };
  }
  const data = parsed.data;

  const instapayPaymentLink = normalizeInstapayLink(data.instapayPaymentLink);
  const storedInstapayAccount = instapayPaymentLink
    ? `${data.instapayAccount}\n${instapayPaymentLink}`
    : data.instapayAccount;

  const deliveryAreas: string[] = [];
  const deliveryFees: Record<string, number> = {};
  for (const governorate of data.deliveryGovernorates) {
    for (const area of governorate.areas) {
      const key = composeDeliveryAreaName(governorate.name, area.name);
      deliveryAreas.push(key);
      deliveryFees[key] = Number(area.fee);
    }
  }
  const freeDeliveryThreshold = data.freeDeliveryThreshold
    ? Number(data.freeDeliveryThreshold)
    : null;

  // Waiving keeps the configured prices in the `*_before_waiver` columns while
  // the live columns hold zeros, so the storefront charges no delivery fee.
  const zeroDeliveryFees = Object.fromEntries(
    deliveryAreas.map((area) => [area, 0]),
  );

  const supabase = await createClient();
  try {
    const { data: savedRow, error } = await supabase
      .from("store_settings")
      .upsert(
        {
          id: true,
          welcome_message: data.welcomeMessage,
          welcome_paragraph: data.welcomeParagraph,
          store_note: data.storeNote,
          facebook_url: data.facebookUrl,
          tiktok_url: data.tiktokUrl,
          instagram_url: data.instagramUrl,
          youtube_url: data.youtubeUrl,
          store_phone: data.storePhone,
          whatsapp_phone: data.whatsappPhone,
          alternate_contact_phone: data.alternateContactPhone,
          cash_on_delivery_enabled: data.cashEnabled,
          instapay_enabled: data.instapayEnabled,
          instapay_account: storedInstapayAccount,
          ordering_enabled: data.orderingEnabled,
          store_closed_message: data.storeClosedMessage,
          delivery_fee: data.deliveryFeeWaived
            ? 0
            : Number(data.deliveryFee),
          delivery_areas: deliveryAreas,
          delivery_fees: data.deliveryFeeWaived
            ? zeroDeliveryFees
            : deliveryFees,
          delivery_fee_waived: data.deliveryFeeWaived,
          delivery_fee_before_waiver: data.deliveryFeeWaived
            ? Number(data.deliveryFee)
            : null,
          delivery_fees_before_waiver: data.deliveryFeeWaived
            ? deliveryFees
            : null,
          free_delivery_threshold: freeDeliveryThreshold,
          working_days: data.workingDays,
          holidays: data.holidays,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" },
      )
      .select("id")
      .single();

    if (error) {
      const errorText = [error.message, error.details, error.hint]
        .filter(Boolean)
        .join(" ");
      if (/welcome_(message|paragraph)/i.test(errorText)) {
        console.error("Store settings welcome columns are missing.", error);
        return {
          error:
            "نصوص الصفحة الرئيسية محتاجة تحديث قاعدة البيانات أول مرة. شغّل كود SQL المرفق ثم حاول الحفظ تاني.",
        };
      }
      if (/store_note/i.test(errorText)) {
        console.error("Store settings note column is missing.", error);
        return {
          error:
            "ملاحظة المتجر محتاجة تحديث قاعدة البيانات أول مرة. شغّل كود SQL المرفق ثم حاول الحفظ تاني.",
        };
      }
      if (/delivery_fee.*waiver|before_waiver/i.test(errorText)) {
        console.error(
          "Store settings delivery waiver columns are missing.",
          error,
        );
        return {
          error:
            "خيار إلغاء رسوم التوصيل محتاج تحديث قاعدة البيانات أول مرة. شغّل كود SQL المرفق ثم حاول الحفظ تاني.",
        };
      }
      if (/free_delivery_threshold/i.test(errorText)) {
        console.error(
          "Store settings free delivery threshold column is missing.",
          error,
        );
        return {
          error:
            "خيار التوصيل المجاني محتاج تحديث قاعدة البيانات أول مرة. شغّل كود SQL المرفق ثم حاول الحفظ تاني.",
        };
      }

      console.error("Unable to save store settings.", error);
      return { error: "تعذر حفظ إعدادات المتجر، يرجى المحاولة مرة أخرى." };
    }

    if (!savedRow) {
      console.error("Unable to save store settings: no row was returned.");
      return { error: "تعذر حفظ إعدادات المتجر، يرجى المحاولة مرة أخرى." };
    }
  } catch (error) {
    console.error("Unable to save store settings.", error);
    return { error: "تعذر حفظ إعدادات المتجر، يرجى المحاولة مرة أخرى." };
  }

  revalidatePath("/dashboard/settings");
  revalidatePath("/", "layout");
  revalidatePath("/checkout");
  return { success: true };
}
