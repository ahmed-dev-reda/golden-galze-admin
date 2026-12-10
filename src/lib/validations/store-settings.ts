import { z } from "zod";

import {
  WORKING_DAY_OPTIONS,
  type StoreSettings,
} from "@/lib/store-settings";

const MONEY_PATTERN = /^\d{1,8}(?:\.\d{1,2})?$/;
const PHONE_PATTERN = /^[+0-9\s()-]{8,20}$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function normalizeInstapayLink(value: string) {
  const link = value.trim();
  if (/^ipn\.eg\//i.test(link)) return `https://${link}`;
  if (/^http:\/\/ipn\.eg\//i.test(link)) {
    return link.replace(/^http:/i, "https:");
  }
  return link;
}

function isValidHttpUrl(value: string) {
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

const optionalUrlSchema = z
  .string()
  .trim()
  .max(2048, "الرابط طويل جدًا.")
  .refine(
    (value) => !value || isValidHttpUrl(value),
    "يرجى إدخال روابط صحيحة تبدأ بـ http أو https.",
  );

const optionalPhoneSchema = z
  .string()
  .trim()
  .refine((value) => !value || PHONE_PATTERN.test(value), "رقم التواصل غير صحيح.");

const moneySchema = z
  .string()
  .trim()
  .regex(
    MONEY_PATTERN,
    "سعر التوصيل يجب أن يكون رقمًا غير سالب وبحد أقصى منزلتين عشريتين.",
  );

const optionalThresholdSchema = z
  .string()
  .trim()
  .refine(
    (value) =>
      value === "" ||
      (MONEY_PATTERN.test(value) && Number(value) > 0),
    "رقم التوصيل المجاني يجب أن يكون رقمًا أكبر من صفر، أو اتركه فاضي لإلغاء الخيار.",
  );

const instapayLinkSchema = z
  .string()
  .trim()
  .refine(
    (value) =>
      !value ||
      /^https:\/\/ipn\.eg\/S\/[^\s]+$/i.test(normalizeInstapayLink(value)),
    "رابط الدفع InstaPay غير صحيح.",
  );

export const storeSettingsFormSchema = z
  .object({
    welcomeMessage: z
      .string()
      .trim()
      .min(1, "أدخل عنوان الصفحة الرئيسية.")
      .max(200, "عنوان الصفحة الرئيسية يجب ألا يزيد عن 200 حرف."),
    welcomeParagraph: z
      .string()
      .trim()
      .min(1, "أدخل وصف الصفحة الرئيسية.")
      .max(1000, "وصف الصفحة الرئيسية يجب ألا يزيد عن 1000 حرف."),
    storeNote: z
      .string()
      .trim()
      .max(300, "ملاحظة المتجر يجب ألا تزيد عن 300 حرف."),
    facebookUrl: optionalUrlSchema,
    tiktokUrl: optionalUrlSchema,
    instagramUrl: optionalUrlSchema,
    youtubeUrl: optionalUrlSchema,
    storePhone: optionalPhoneSchema,
    whatsappPhone: optionalPhoneSchema,
    alternateContactPhone: optionalPhoneSchema,
    cashEnabled: z.boolean(),
    instapayEnabled: z.boolean(),
    instapayAccount: z
      .string()
      .trim()
      .max(200, "بيانات حساب InstaPay طويلة جدًا."),
    instapayPaymentLink: instapayLinkSchema,
    orderingEnabled: z.boolean(),
    storeClosedMessage: z
      .string()
      .trim()
      .max(300, "رسالة إغلاق المتجر يجب ألا تزيد عن 300 حرف."),
    deliveryFee: moneySchema,
    freeDeliveryThreshold: optionalThresholdSchema,
    deliveryFeeWaived: z.boolean(),
    deliveryAreas: z
      .array(
        z.object({
          name: z
            .string()
            .trim()
            .min(1, "اكتب اسم المنطقة.")
            .max(100, "اسم المنطقة يجب ألا يزيد عن 100 حرف."),
          fee: moneySchema,
        }),
      )
      .min(1, "أضف منطقة توصيل واحدة على الأقل.")
      .max(50, "لا يمكن إضافة أكثر من 50 منطقة."),
    workingDays: z
      .array(z.enum(WORKING_DAY_OPTIONS))
      .max(WORKING_DAY_OPTIONS.length, "أيام العمل غير صحيحة."),
    holidays: z
      .array(z.string().regex(DATE_PATTERN, "تاريخ الإجازة غير صحيح."))
      .max(60, "لا يمكن إضافة أكثر من 60 يوم إجازة."),
  })
  .superRefine((values, ctx) => {
    if (values.instapayEnabled && !values.instapayAccount) {
      ctx.addIssue({
        code: "custom",
        path: ["instapayAccount"],
        message: "أدخل بيانات حساب InstaPay أو أوقف InstaPay.",
      });
    }

    const seen = new Set<string>();
    values.deliveryAreas.forEach((area, index) => {
      const key = area.name.trim().toLocaleLowerCase();
      if (seen.has(key)) {
        ctx.addIssue({
          code: "custom",
          path: ["deliveryAreas", index, "name"],
          message: "هذه المنطقة موجودة بالفعل.",
        });
      }
      seen.add(key);
    });
  });

export type StoreSettingsFormValues = z.infer<typeof storeSettingsFormSchema>;

/** A new delivery area typed in the "add area" input before it is appended. */
export const newDeliveryAreaNameSchema = z
  .string()
  .trim()
  .min(1, "اكتب اسم المنطقة أولًا.")
  .max(100, "اسم المنطقة يجب ألا يزيد عن 100 حرف.");

/** A new holiday date typed in the "add holiday" input. */
export const newHolidaySchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "اختر تاريخ الإجازة أولًا.");

/** Maps the saved settings to the shape used by react-hook-form. */
export function toStoreSettingsFormValues(
  settings: StoreSettings,
): StoreSettingsFormValues {
  return {
    welcomeMessage: settings.welcome_message,
    welcomeParagraph: settings.welcome_paragraph,
    storeNote: settings.store_note,
    facebookUrl: settings.facebook_url,
    tiktokUrl: settings.tiktok_url,
    instagramUrl: settings.instagram_url,
    youtubeUrl: settings.youtube_url,
    storePhone: settings.store_phone,
    whatsappPhone: settings.whatsapp_phone,
    alternateContactPhone: settings.alternate_contact_phone,
    cashEnabled: settings.cash_on_delivery_enabled,
    instapayEnabled: settings.instapay_enabled,
    instapayAccount: settings.instapay_account,
    instapayPaymentLink: settings.instapay_payment_link,
    orderingEnabled: settings.ordering_enabled,
    storeClosedMessage: settings.store_closed_message,
    deliveryFee: String(settings.delivery_fee),
    freeDeliveryThreshold:
      settings.free_delivery_threshold === null
        ? ""
        : String(settings.free_delivery_threshold),
    deliveryFeeWaived: settings.delivery_fee_waived,
    deliveryAreas: settings.delivery_areas.map((area) => ({
      name: area,
      fee: String(settings.delivery_fees[area] ?? settings.delivery_fee),
    })),
    workingDays: settings.working_days.filter(
      (day): day is (typeof WORKING_DAY_OPTIONS)[number] =>
        WORKING_DAY_OPTIONS.includes(day as never),
    ),
    holidays: [...settings.holidays],
  };
}
