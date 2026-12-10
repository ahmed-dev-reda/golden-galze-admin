import { z } from "zod";

export const MAX_TODAY_STOCK = 100000;

export const stockFormSchema = z.object({
  quantity: z
    .string()
    .trim()
    .min(1, "أدخل كمية صحيحة غير سالبة (يمكنك إدخال صفر).")
    .regex(
      /^\d{1,6}(?:\.\d{1,2})?$/,
      "أدخل كمية صحيحة غير سالبة (يمكنك إدخال صفر).",
    )
    .refine(
      (value) => Number(value) <= MAX_TODAY_STOCK,
      "أدخل كمية بين 0 و100000 (الصفر مسموح).",
    ),
});

export type StockFormValues = z.infer<typeof stockFormSchema>;

export const stockQuantitySchema = z
  .number({ message: "أدخل كمية بين 0 و100000 (الصفر مسموح)." })
  .finite("أدخل كمية بين 0 و100000 (الصفر مسموح).")
  .min(0, "أدخل كمية بين 0 و100000 (الصفر مسموح).")
  .max(MAX_TODAY_STOCK, "أدخل كمية بين 0 و100000 (الصفر مسموح).");
