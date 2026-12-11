import { z } from "zod";

const ORDER_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const orderIdSchema = z
  .string()
  .regex(ORDER_ID_PATTERN, "رقم الطلب غير صالح.");

export const orderStatusRequestSchema = z.object({
  orderId: orderIdSchema,
  // Accept the actual stored values instead of assuming a fixed enum.
  status: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z_]{2,40}$/, "حالة الطلب غير صالحة."),
});

export const postponeOrderSchema = z.object({
  orderId: orderIdSchema,
  deliveryDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "تاريخ التسليم غير صالح."),
});

export const orderStatusFormSchema = z.object({
  status: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z_]{2,40}$/, "حالة الطلب غير صالحة."),
});

export type OrderStatusFormValues = z.infer<typeof orderStatusFormSchema>;

export const orderItemEditSchema = z.object({
  productId: z.string().regex(ORDER_ID_PATTERN, "المنتج غير صالح."),
  quantity: z
    .number()
    .int("الكمية لازم تكون رقم صحيح.")
    .min(1, "الكمية لازم تكون قطعة واحدة على الأقل.")
    .max(50, "الكمية القصوى لكل منتج 50 قطعة."),
});

export type OrderItemEditValues = z.infer<typeof orderItemEditSchema>;

export const updateOrderItemsSchema = z
  .object({
    orderId: orderIdSchema,
    items: z
      .array(orderItemEditSchema)
      .min(1, "أضف منتجًا واحدًا على الأقل للطلب.")
      .max(30, "لا يمكن إضافة أكثر من 30 صنفًا للطلب."),
  })
  .superRefine((values, ctx) => {
    const seen = new Set<string>();
    values.items.forEach((item, index) => {
      if (seen.has(item.productId)) {
        ctx.addIssue({
          code: "custom",
          path: ["items", index, "productId"],
          message: "هذا المنتج مضاف بالفعل، عدّل كميته بدل إضافته مرتين.",
        });
      }
      seen.add(item.productId);
    });
  });

export type UpdateOrderItemsValues = z.infer<typeof updateOrderItemsSchema>;
