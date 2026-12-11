"use server";

import { requireAdmin } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";
import { changeEmailSchema } from "@/lib/validations/auth";
import { firstZodError } from "@/lib/validations/utils";

type ChangeEmailResult = {
  error?: string;
  success?: boolean;
  /** Success text shown to the admin, explaining whether confirmation is needed. */
  message?: string;
};

function emailErrorMessage(code: string | undefined, message: string) {
  if (code === "email_exists" || /already (been )?registered/i.test(message)) {
    return "هذا البريد الإلكتروني مستخدم بالفعل في حساب آخر.";
  }
  if (
    code === "over_email_send_rate_limit" ||
    /rate limit|too many/i.test(message)
  ) {
    return "تم إرسال روابط كثيرة في وقت قصير. استنى شوية وحاول تاني.";
  }
  return "تعذر تغيير البريد الإلكتروني، يرجى المحاولة مرة أخرى.";
}

/**
 * Changes the signed-in admin email. The current password is verified with a
 * fresh sign-in first, so a hijacked session cannot silently move the account.
 */
export async function changeEmail(
  formData: FormData,
): Promise<ChangeEmailResult> {
  const user = await requireAdmin();

  const parsed = changeEmailSchema.safeParse({
    email: formData.get("email"),
    currentPassword: formData.get("current_password"),
  });
  if (!parsed.success) {
    return { error: firstZodError(parsed.error) };
  }

  if (!user.email) {
    return { error: "لا يوجد بريد إلكتروني مرتبط بهذا الحساب." };
  }
  if (parsed.data.email.toLowerCase() === user.email.toLowerCase()) {
    return { error: "البريد الإلكتروني الجديد مطابق للبريد الحالي." };
  }

  const supabase = await createClient();

  const { error: verifyError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: parsed.data.currentPassword,
  });
  if (verifyError) {
    return { error: "كلمة المرور الحالية غير صحيحة." };
  }

  const { data, error } = await supabase.auth.updateUser({
    email: parsed.data.email,
  });
  if (error) {
    console.error("Unable to update the admin email.", error);
    return { error: emailErrorMessage(error.code, error.message) };
  }

  // With email confirmation enabled Supabase keeps the old address and stores
  // the requested one in `new_email` until the confirmation link is opened.
  const updatedEmail = data.user?.email?.toLowerCase();
  const pendingConfirmation =
    updatedEmail !== parsed.data.email.toLowerCase();

  return {
    success: true,
    message: pendingConfirmation
      ? "تم إرسال رابط تأكيد. افتح الرسالة اللي وصلت على البريد القديم والجديد لتأكيد تغيير البريد."
      : "تم تغيير البريد الإلكتروني بنجاح. استخدم البريد الجديد في تسجيل الدخول.",
  };
}
