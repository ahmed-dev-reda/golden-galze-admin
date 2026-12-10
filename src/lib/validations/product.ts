import { z } from "zod";

import { isDonutCategory } from "@/lib/donut-categories";

const PRICE_PATTERN = /^\d{1,8}(?:\.\d{1,2})?$/;
const STOCK_PATTERN = /^\d{1,6}(?:\.\d{1,2})?$/;

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export const MAX_TODAY_STOCK = 100000;

const imageSchema = z
  .instanceof(File)
  .nullable()
  .refine(
    (file) =>
      file === null ||
      (file.size <= MAX_IMAGE_BYTES && ALLOWED_IMAGE_TYPES.includes(file.type)),
    "الصورة يجب أن تكون JPG أو PNG أو WebP وبحد أقصى 5MB.",
  );

const baseProductFields = {
  name: z
    .string()
    .trim()
    .min(1, "من فضلك أدخل اسم الدونات.")
    .max(100, "اسم الدونات يجب ألا يزيد عن 100 حرف."),
  price: z
    .string()
    .trim()
    .regex(
      PRICE_PATTERN,
      "السعر يجب أن يكون رقمًا أكبر من صفر بحد أقصى منزلتين عشريتين.",
    )
    .refine(
      (value) => Number(value) > 0,
      "السعر يجب أن يكون رقمًا أكبر من صفر بحد أقصى منزلتين عشريتين.",
    ),
  todayStock: z
    .string()
    .trim()
    .refine(
      (value) =>
        value === "" ||
        (STOCK_PATTERN.test(value) && Number(value) <= MAX_TODAY_STOCK),
      "كمية اليوم يجب أن تكون رقمًا غير سالب وبحد أقصى 100000.",
    ),
  category: z
    .string()
    .refine(
      (value) => Boolean(isDonutCategory(value)),
      "من فضلك اختر نوع الدونات.",
    ),
  isAvailable: z.boolean(),
};

export const productImageSchema = z
  .instanceof(File)
  .refine(
    (file) =>
      file.size <= MAX_IMAGE_BYTES && ALLOWED_IMAGE_TYPES.includes(file.type),
    "الصورة يجب أن تكون JPG أو PNG أو WebP وبحد أقصى 5MB.",
  )
  .nullable();

export const productFormSchema = z.object({
  ...baseProductFields,
  image: imageSchema,
});

export type ProductFormValues = z.infer<typeof productFormSchema>;

export const editProductFormSchema = z.object({
  ...baseProductFields,
  image: imageSchema,
  imageUrl: z.string().nullable(),
});

export type EditProductFormValues = z.infer<typeof editProductFormSchema>;

/** Text fields exactly as received in the server action FormData. */
export const productFormDataSchema = z.object({
  name: baseProductFields.name,
  price: baseProductFields.price,
  today_stock: baseProductFields.todayStock,
  category: baseProductFields.category,
  is_available: z.enum(["true", "false"], {
    message: "حالة توفر المنتج غير صحيحة.",
  }),
});

export const productIdSchema = z
  .string()
  .min(1, "المنتج غير صالح.")
  .max(128, "المنتج غير صالح.");

export const updateProductFormDataSchema = productFormDataSchema.extend({
  id: productIdSchema,
  remove_image: z.enum(["true", "false"], {
    message: "بيانات الصورة غير صحيحة.",
  }),
});
