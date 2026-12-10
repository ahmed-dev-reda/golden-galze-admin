"use server";

import { requireAdmin } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";
import { changePasswordSchema } from "@/lib/validations/auth";
import { firstZodError } from "@/lib/validations/utils";

type ChangePasswordResult = { error?: string; success?: boolean };

/**
 * Changes the signed-in admin password. The current password is verified by a
 * fresh sign-in first, so a hijacked session cannot silently rotate it.
 */
export async function changePassword(
  formData: FormData,
): Promise<ChangePasswordResult> {
  const user = await requireAdmin();

  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("current_password"),
    newPassword: formData.get("new_password"),
    confirmPassword: formData.get("confirm_password"),
  });

  if (!parsed.success) {
    return { error: firstZodError(parsed.error) };
  }

  if (!user.email) {
    return { error: "لا يوجد بريد إلكتروني مرتبط بهذا الحساب." };
  }

  const supabase = await createClient();

  const { error: verifyError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: parsed.data.currentPassword,
  });
  if (verifyError) {
    return { error: "كلمة المرور الحالية غير صحيحة." };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.newPassword,
  });
  if (error) {
    console.error("Unable to update the admin password.", error);
    return { error: "تعذر تغيير كلمة المرور، يرجى المحاولة مرة أخرى." };
  }

  return { success: true };
}
