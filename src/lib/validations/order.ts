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

export const postponeFormSchema = z.object({
  deliveryDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "تاريخ التسليم غير صالح."),
});

export type PostponeFormValues = z.infer<typeof postponeFormSchema>;
