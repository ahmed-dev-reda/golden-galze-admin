"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";
import { WORKING_DAY_OPTIONS } from "@/lib/store-settings";

type SaveStoreSettingsResult = { error?: string; success?: boolean };

function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : null;
}

function isValidOptionalUrl(value: string) {
  if (!value) return true;
  if (value.length > 2048) return false;

  try {
    const url = new URL(value);
    return (
      (url.protocol === "https:" || url.protocol === "http:") &&
      url.hostname.length > 0
    );
  } catch {
    return false;
  }
}

function isValidOptionalPhone(value: string) {
  return !value || /^[+0-9\s()-]{8,20}$/.test(value);
}

function isValidOptionalInstapayLink(value: string) {
  if (!value) return true;
  if (value.length > 2048) return false;
  return /^https:\/\/ipn\.eg\/S\/[^\s]+$/i.test(value);
}

function normalizeInstapayLink(value: string) {
  const link = value.trim();
  if (/^ipn\.eg\//i.test(link)) return `https://${link}`;
  if (/^http:\/\/ipn\.eg\//i.test(link)) {
    return link.replace(/^http:/i, "https:");
  }
  return link;
}

export async function saveStoreSettings(
  formData: FormData,
): Promise<SaveStoreSettingsResult> {
  await requireAdmin();

  const facebookUrl = getString(formData, "facebook_url");
  const tiktokUrl = getString(formData, "tiktok_url");
  const instagramUrl = getString(formData, "instagram_url");
  const youtubeUrl = getString(formData, "youtube_url");
  const storePhone = getString(formData, "store_phone");
  const whatsappPhone = getString(formData, "whatsapp_phone");
  const alternateContactPhone = getString(formData, "alternate_contact_phone");
  const instapayAccount = getString(formData, "instapay_account");
  const instapayPaymentLinkRaw = getString(
    formData,
    "instapay_payment_link",
  );
  const storeClosedMessage = getString(formData, "store_closed_message");
  const welcomeMessage = getString(formData, "welcome_message");
  const welcomeParagraph = getString(formData, "welcome_paragraph");
  const storeNote = getString(formData, "store_note");
  const cashEnabledValue = formData.get("cash_on_delivery_enabled");
  const instapayEnabledValue = formData.get("instapay_enabled");
  const orderingEnabledValue = formData.get("ordering_enabled");
  const cashEnabled = cashEnabledValue === "on";
  const instapayEnabled = instapayEnabledValue === "on";
  const orderingEnabled = orderingEnabledValue === "on";
  const deliveryFeeValue = getString(formData, "delivery_fee");
  const deliveryFeesValue = getString(formData, "delivery_fees");
  const deliveryFeeWaivedValue = formData.get("delivery_fee_waived");
  const deliveryFeeWaived = deliveryFeeWaivedValue === "on";
  const freeDeliveryThresholdValue = getString(
    formData,
    "free_delivery_threshold",
  );
  const rawAreas = formData.getAll("delivery_areas");

  if (
    facebookUrl === null ||
    tiktokUrl === null ||
    instagramUrl === null ||
    youtubeUrl === null ||
    storePhone === null ||
    whatsappPhone === null ||
    alternateContactPhone === null ||
    instapayAccount === null ||
    instapayPaymentLinkRaw === null ||
    storeClosedMessage === null ||
    welcomeMessage === null ||
    welcomeParagraph === null ||
    storeNote === null ||
    ![facebookUrl, tiktokUrl, instagramUrl, youtubeUrl].every(
      isValidOptionalUrl,
    )
  ) {
    return { error: "يرجى إدخال روابط صحيحة تبدأ بـ http أو https." };
  }

  const instapayPaymentLink = normalizeInstapayLink(instapayPaymentLinkRaw);

  if (
    ![cashEnabledValue, instapayEnabledValue, orderingEnabledValue].every(
      (value) => value === null || value === "on",
    ) ||
    (deliveryFeeWaivedValue !== null && deliveryFeeWaivedValue !== "on") ||
    ![storePhone, whatsappPhone, alternateContactPhone].every(
      isValidOptionalPhone,
    ) ||
    instapayAccount.length > 200 ||
    !isValidOptionalInstapayLink(instapayPaymentLink) ||
    storeClosedMessage.length > 300 ||
    !welcomeMessage ||
    welcomeMessage.length > 200 ||
    !welcomeParagraph ||
    welcomeParagraph.length > 1000 ||
    storeNote.length > 300 ||
    (instapayEnabled && !instapayAccount)
  ) {
    return {
      error:
        "يرجى مراجعة نصوص الصفحة الرئيسية وأرقام التواصل وبيانات InstaPay ورسالة الإغلاق.",
    };
  }

  if (
    !deliveryFeeValue ||
    !/^\d{1,8}(?:\.\d{1,2})?$/.test(deliveryFeeValue)
  ) {
    return { error: "سعر التوصيل يجب أن يكون رقمًا غير سالب وبحد أقصى منزلتين عشريتين." };
  }

  if (
    freeDeliveryThresholdValue !== null &&
    freeDeliveryThresholdValue !== "" &&
    (!/^\d{1,8}(?:\.\d{1,2})?$/.test(freeDeliveryThresholdValue) ||
      Number(freeDeliveryThresholdValue) <= 0)
  ) {
    return {
      error:
        "رقم التوصيل المجاني يجب أن يكون رقمًا أكبر من صفر، أو اتركه فاضي لإلغاء الخيار.",
    };
  }
  const freeDeliveryThreshold = freeDeliveryThresholdValue
    ? Number(freeDeliveryThresholdValue)
    : null;

  const deliveryAreas = rawAreas.map((area) =>
    typeof area === "string" ? area.trim() : "",
  );
  const normalizedAreas = deliveryAreas.map((area) => area.toLocaleLowerCase());
  if (
    rawAreas.some((area) => typeof area !== "string") ||
    deliveryAreas.length === 0 ||
    deliveryAreas.length > 50 ||
    deliveryAreas.some((area) => !area || area.length > 100) ||
    new Set(normalizedAreas).size !== normalizedAreas.length
  ) {
    return {
      error: "أضف منطقة واحدة على الأقل، وتأكد من عدم تكرار المناطق أو تركها فارغة.",
    };
  }

  let deliveryFeesInput: unknown;
  try {
    deliveryFeesInput = deliveryFeesValue ? JSON.parse(deliveryFeesValue) : null;
  } catch {
    return { error: "تعذر قراءة أسعار التوصيل لكل منطقة." };
  }
  if (
    !deliveryFeesInput ||
    typeof deliveryFeesInput !== "object" ||
    Array.isArray(deliveryFeesInput)
  ) {
    return { error: "حدد سعر توصيل صحيحًا لكل منطقة." };
  }
  const deliveryFees: Record<string, number> = {};
  for (const area of deliveryAreas) {
    const fee = (deliveryFeesInput as Record<string, unknown>)[area];
    if (
      typeof fee !== "number" ||
      !Number.isFinite(fee) ||
      fee < 0 ||
      !/^\d{1,8}(?:\.\d{1,2})?$/.test(String(fee))
    ) {
      return { error: `سعر التوصيل لمنطقة ${area} غير صحيح.` };
    }
    deliveryFees[area] = fee;
  }

  const workingDays = formData
    .getAll("working_days")
    .filter((value): value is string => typeof value === "string");
  if (
    workingDays.length > WORKING_DAY_OPTIONS.length ||
    workingDays.some((day) => !WORKING_DAY_OPTIONS.includes(day as never))
  ) {
    return { error: "أيام العمل غير صحيحة." };
  }

  const holidays = formData
    .getAll("holidays")
    .filter((value): value is string => typeof value === "string")
    .filter((value) => /^\d{4}-\d{2}-\d{2}$/.test(value));
  if (holidays.length > 60) {
    return { error: "لا يمكن إضافة أكثر من 60 يوم إجازة." };
  }

  const storedInstapayAccount = instapayPaymentLink
    ? `${instapayAccount}\n${instapayPaymentLink}`
    : instapayAccount;

  // Waiving keeps the configured prices in the `*_before_waiver` columns while
  // the live columns hold zeros, so the storefront charges no delivery fee.
  const zeroDeliveryFees = Object.fromEntries(
    deliveryAreas.map((area) => [area, 0]),
  );

  const supabase = await createClient();
  try {
    const { data, error } = await supabase
      .from("store_settings")
      .upsert(
        {
          id: true,
          welcome_message: welcomeMessage,
          welcome_paragraph: welcomeParagraph,
          store_note: storeNote,
          facebook_url: facebookUrl,
          tiktok_url: tiktokUrl,
          instagram_url: instagramUrl,
          youtube_url: youtubeUrl,
          store_phone: storePhone,
          whatsapp_phone: whatsappPhone,
          alternate_contact_phone: alternateContactPhone,
          cash_on_delivery_enabled: cashEnabled,
          instapay_enabled: instapayEnabled,
          instapay_account: storedInstapayAccount,
          ordering_enabled: orderingEnabled,
          store_closed_message: storeClosedMessage,
          delivery_fee: deliveryFeeWaived ? 0 : Number(deliveryFeeValue),
          delivery_areas: deliveryAreas,
          delivery_fees: deliveryFeeWaived ? zeroDeliveryFees : deliveryFees,
          delivery_fee_waived: deliveryFeeWaived,
          delivery_fee_before_waiver: deliveryFeeWaived
            ? Number(deliveryFeeValue)
            : null,
          delivery_fees_before_waiver: deliveryFeeWaived ? deliveryFees : null,
          free_delivery_threshold: freeDeliveryThreshold,
          working_days: workingDays,
          holidays,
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
        console.error("Store settings delivery waiver columns are missing.", error);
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

    if (!data) {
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
