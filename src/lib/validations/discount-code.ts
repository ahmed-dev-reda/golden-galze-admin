import { z } from "zod";

import { DISCOUNT_TYPES } from "@/lib/discount-codes";

const MONEY_PATTERN = /^\d{1,8}(?:\.\d{1,2})?$/;
const CODE_PATTERN = /^[A-Za-z0-9_-]+$/;

const requiredValueMessage = "أدخل قيمة الخصم.";
const invalidValueMessage =
  "قيمة الخصم لازم تكون رقم أكبر من صفر بحد أقصى منزلتين عشريتين.";
const invalidMinCartMessage =
  "الحد الأدنى لقيمة السلة لازم يكون رقمًا صحيحًا بحد أقصى منزلتين عشريتين.";
const invalidMaxDiscountMessage =
  "الحد الأقصى للخصم لازم يكون رقمًا أكبر من صفر بحد أقصى منزلتين عشريتين.";

/**
 * The add-discount-code form. The server action reuses this schema, so the
 * values stay identical between the browser and the database write.
 */
export const discountCodeFormSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(3, "كود الخصم لازم يكون 3 حروف على الأقل.")
      .max(40, "كود الخصم يجب ألا يزيد عن 40 حرفًا.")
      .regex(
        CODE_PATTERN,
        "كود الخصم يقبل حروف إنجليزي وأرقام و - و _ فقط.",
      ),
    type: z.enum(DISCOUNT_TYPES, { message: "اختر نوع الخصم." }),
    value: z.string().trim(),
    minCartValue: z.string().trim(),
    maxDiscount: z.string().trim(),
  })
  .superRefine((values, ctx) => {
    if (values.type !== "free_shipping") {
      if (!values.value) {
        ctx.addIssue({
          code: "custom",
          path: ["value"],
          message: requiredValueMessage,
        });
      } else if (
        !MONEY_PATTERN.test(values.value) ||
        Number(values.value) <= 0
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["value"],
          message: invalidValueMessage,
        });
      } else if (values.type === "percentage" && Number(values.value) > 100) {
        ctx.addIssue({
          code: "custom",
          path: ["value"],
          message: "نسبة الخصم لازم تكون من 0.01 إلى 100.",
        });
      }
    }

    if (
      values.minCartValue &&
      (!MONEY_PATTERN.test(values.minCartValue) ||
        Number(values.minCartValue) < 0)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["minCartValue"],
        message: invalidMinCartMessage,
      });
    }

    if (
      values.maxDiscount &&
      (!MONEY_PATTERN.test(values.maxDiscount) ||
        Number(values.maxDiscount) <= 0)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["maxDiscount"],
        message: invalidMaxDiscountMessage,
      });
    }
  });

export type DiscountCodeFormValues = z.infer<typeof discountCodeFormSchema>;

export const discountCodeIdSchema = z
  .string()
  .min(1, "كود الخصم غير صالح.")
  .max(128, "كود الخصم غير صالح.");
