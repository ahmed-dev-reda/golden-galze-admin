import { z } from "zod";

export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 72;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "أدخل البريد الإلكتروني.")
    .max(254, "البريد الإلكتروني طويل جدًا.")
    .regex(EMAIL_PATTERN, "البريد الإلكتروني غير صحيح."),
  password: z
    .string()
    .min(1, "أدخل كلمة المرور.")
    .max(1024, "كلمة المرور غير صحيحة."),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "أدخل كلمة المرور الحالية أولًا.")
      .max(1024, "كلمة المرور الحالية غير صحيحة."),
    newPassword: z
      .string()
      .min(
        MIN_PASSWORD_LENGTH,
        `كلمة المرور الجديدة يجب أن تكون بين ${MIN_PASSWORD_LENGTH} و${MAX_PASSWORD_LENGTH} حرفًا.`,
      )
      .max(
        MAX_PASSWORD_LENGTH,
        `كلمة المرور الجديدة يجب أن تكون بين ${MIN_PASSWORD_LENGTH} و${MAX_PASSWORD_LENGTH} حرفًا.`,
      ),
    confirmPassword: z.string().min(1, "أكد كلمة المرور الجديدة."),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "تأكيد كلمة المرور غير مطابق لكلمة المرور الجديدة.",
  })
  .refine((values) => values.newPassword !== values.currentPassword, {
    path: ["newPassword"],
    message: "كلمة المرور الجديدة يجب أن تختلف عن الحالية.",
  });

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;

export const changeEmailSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "أدخل البريد الإلكتروني الجديد.")
    .max(254, "البريد الإلكتروني طويل جدًا.")
    .regex(EMAIL_PATTERN, "البريد الإلكتروني غير صحيح."),
  currentPassword: z
    .string()
    .min(1, "أدخل كلمة المرور الحالية أولًا.")
    .max(1024, "كلمة المرور الحالية غير صحيحة."),
});

export type ChangeEmailFormValues = z.infer<typeof changeEmailSchema>;
