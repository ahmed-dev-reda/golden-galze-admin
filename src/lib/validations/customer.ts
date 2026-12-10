import { z } from "zod";

export const phoneSchema = z
  .string()
  .trim()
  .min(1, "يرجى إدخال رقم هاتف صحيح.")
  .max(32, "رقم الهاتف طويل جدًا.")
  .regex(/^[+0-9\s()-]{8,32}$/, "يرجى إدخال رقم هاتف صحيح.");

export const customerIdSchema = z
  .string()
  .min(1, "بيانات العميل غير صحيحة.")
  .max(128, "بيانات العميل غير صحيحة.");

export const blockCustomerByPhoneFormSchema = z.object({
  phone: phoneSchema,
});

export type BlockCustomerByPhoneFormValues = z.infer<
  typeof blockCustomerByPhoneFormSchema
>;
