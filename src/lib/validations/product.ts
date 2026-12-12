import { z } from "zod";

const PRICE_PATTERN = /^\d{1,8}(?:\.\d{1,2})?$/;
const STOCK_PATTERN = /^\d{1,6}(?:\.\d{1,2})?$/;

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export const MAX_TODAY_STOCK = 100000;

/** Product categories are free text, shared by the forms and the delete action. */
export const productCategorySchema = z
  .string()
  .trim()
  .min(1, "من فضلك أدخل أو اختر الصنف.")
  .max(60, "اسم الصنف يجب ألا يزيد عن 60 حرفًا.");

const imageSchema = z
  .instanceof(File)
  .nullable()
  .refine(
    (file) =>
      file === null ||
      (file.size <= MAX_IMAGE_BYTES && ALLOWED_IMAGE_TYPES.includes(file.type)),
    "الصورة يجب أن تكون JPG أو PNG أو WebP وبحد أقصى 5MB.",
  );

const priceSchema = z
  .string()
  .trim()
  .regex(
    PRICE_PATTERN,
    "السعر الفعلي يجب أن يكون رقمًا أكبر من صفر بحد أقصى منزلتين عشريتين.",
  )
  .refine(
    (value) => Number(value) > 0,
    "السعر الفعلي يجب أن يكون رقمًا أكبر من صفر بحد أقصى منزلتين عشريتين.",
  );

const discountPriceSchema = z
  .string()
  .trim()
  .refine(
    (value) =>
      value === "" ||
      (PRICE_PATTERN.test(value) && Number(value) > 0),
    "سعر الخصم يجب أن يكون رقمًا أكبر من صفر بحد أقصى منزلتين عشريتين، أو اتركه فارغًا.",
  );

const discountPriceBelowActualPriceMessage =
  "سعر الخصم لازم يكون أقل من السعر الفعلي.";

const baseProductFields = {
  name: z
    .string()
    .trim()
    .min(1, "من فضلك أدخل اسم المنتج.")
    .max(100, "اسم المنتج يجب ألا يزيد عن 100 حرف."),
  description: z
    .string()
    .trim()
    .max(2000, "وصف المنتج يجب ألا يزيد عن 2000 حرف."),
  price: priceSchema,
  discountPrice: discountPriceSchema,
  todayStock: z
    .string()
    .trim()
    .refine(
      (value) =>
        value === "" ||
        (STOCK_PATTERN.test(value) && Number(value) <= MAX_TODAY_STOCK),
      "كمية اليوم يجب أن تكون رقمًا غير سالب وبحد أقصى 100000.",
    ),
  // Product categories are free text so the admin can add a new one at any
  // time; the form offers the known categories as suggestions.
  category: productCategorySchema,
  isAvailable: z.boolean(),
};

function discountPriceIsBelowPrice(value: {
  price: string;
  discountPrice: string;
}) {
  return (
    value.discountPrice === "" ||
    Number(value.discountPrice) < Number(value.price)
  );
}

export const productImageSchema = z
  .instanceof(File)
  .refine(
    (file) =>
      file.size <= MAX_IMAGE_BYTES && ALLOWED_IMAGE_TYPES.includes(file.type),
    "الصورة يجب أن تكون JPG أو PNG أو WebP وبحد أقصى 5MB.",
  )
  .nullable();

export const productFormSchema = z
  .object({
    ...baseProductFields,
    image: imageSchema,
  })
  .refine(discountPriceIsBelowPrice, {
    message: discountPriceBelowActualPriceMessage,
    path: ["discountPrice"],
  });

export type ProductFormValues = z.infer<typeof productFormSchema>;

export const editProductFormSchema = z
  .object({
    ...baseProductFields,
    image: imageSchema,
    imageUrl: z.string().nullable(),
  })
  .refine(discountPriceIsBelowPrice, {
    message: discountPriceBelowActualPriceMessage,
    path: ["discountPrice"],
  });

export type EditProductFormValues = z.infer<typeof editProductFormSchema>;

const productFormDataBaseSchema = z.object({
  name: baseProductFields.name,
  description: baseProductFields.description,
  price: baseProductFields.price,
  discount_price: baseProductFields.discountPrice,
  today_stock: baseProductFields.todayStock,
  category: baseProductFields.category,
  is_available: z.enum(["true", "false"], {
    message: "حالة توفر المنتج غير صحيحة.",
  }),
});

function formDataDiscountIsBelowPrice(value: {
  price: string;
  discount_price: string;
}) {
  return (
    value.discount_price === "" || Number(value.discount_price) < Number(value.price)
  );
}

/** Text fields exactly as received in the server action FormData. */
export const productFormDataSchema = productFormDataBaseSchema.refine(
  formDataDiscountIsBelowPrice,
  {
    message: discountPriceBelowActualPriceMessage,
    path: ["discount_price"],
  },
);

export const productIdSchema = z
  .string()
  .min(1, "المنتج غير صالح.")
  .max(128, "المنتج غير صالح.");

export const updateProductFormDataSchema = productFormDataBaseSchema
  .extend({
    id: productIdSchema,
    remove_image: z.enum(["true", "false"], {
      message: "بيانات الصورة غير صحيحة.",
    }),
  })
  .refine(formDataDiscountIsBelowPrice, {
    message: discountPriceBelowActualPriceMessage,
    path: ["discount_price"],
  });
