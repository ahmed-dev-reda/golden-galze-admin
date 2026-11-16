"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";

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

export async function saveStoreSettings(
  formData: FormData,
): Promise<SaveStoreSettingsResult> {
  await requireAdmin();

  const facebookUrl = getString(formData, "facebook_url");
  const tiktokUrl = getString(formData, "tiktok_url");
  const instagramUrl = getString(formData, "instagram_url");
  const youtubeUrl = getString(formData, "youtube_url");
  const deliveryFeeValue = getString(formData, "delivery_fee");
  const rawAreas = formData.getAll("delivery_areas");

  if (
    facebookUrl === null ||
    tiktokUrl === null ||
    instagramUrl === null ||
    youtubeUrl === null ||
    ![facebookUrl, tiktokUrl, instagramUrl, youtubeUrl].every(
      isValidOptionalUrl,
    )
  ) {
    return { error: "يرجى إدخال روابط صحيحة تبدأ بـ http أو https." };
  }

  if (
    !deliveryFeeValue ||
    !/^\d{1,8}(?:\.\d{1,2})?$/.test(deliveryFeeValue)
  ) {
    return { error: "سعر التوصيل يجب أن يكون رقمًا غير سالب وبحد أقصى منزلتين عشريتين." };
  }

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

  const supabase = await createClient();
  try {
    const { data, error } = await supabase
      .from("store_settings")
      .upsert(
        {
          id: true,
          facebook_url: facebookUrl,
          tiktok_url: tiktokUrl,
          instagram_url: instagramUrl,
          youtube_url: youtubeUrl,
          delivery_fee: Number(deliveryFeeValue),
          delivery_areas: deliveryAreas,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" },
      )
      .select("id")
      .single();

    if (error) {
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
  return { success: true };
}
