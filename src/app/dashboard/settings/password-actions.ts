"use server";

import { requireAdmin } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 72;

type ChangePasswordResult = { error?: string; success?: boolean };

function getPassword(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : null;
}

/**
 * Changes the signed-in admin password. The current password is verified by a
 * fresh sign-in first, so a hijacked session cannot silently rotate it.
 */
export async function changePassword(
  formData: FormData,
): Promise<ChangePasswordResult> {
  const user = await requireAdmin();

  const currentPassword = getPassword(formData, "current_password");
  const newPassword = getPassword(formData, "new_password");
  const confirmPassword = getPassword(formData, "confirm_password");

  if (
    currentPassword === null ||
    newPassword === null ||
    confirmPassword === null ||
    currentPassword.length === 0
  ) {
    return { error: "يرجى إدخال كلمة المرور الحالية والجديدة." };
  }
  if (currentPassword.length > 1024) {
    return { error: "كلمة المرور الحالية غير صحيحة." };
  }
  if (
    newPassword.length < MIN_PASSWORD_LENGTH ||
    newPassword.length > MAX_PASSWORD_LENGTH
  ) {
    return {
      error: `كلمة المرور الجديدة يجب أن تكون بين ${MIN_PASSWORD_LENGTH} و${MAX_PASSWORD_LENGTH} حرفًا.`,
    };
  }
  if (newPassword !== confirmPassword) {
    return { error: "تأكيد كلمة المرور غير مطابق لكلمة المرور الجديدة." };
  }
  if (newPassword === currentPassword) {
    return { error: "كلمة المرور الجديدة يجب أن تختلف عن الحالية." };
  }
  if (!user.email) {
    return { error: "لا يوجد بريد إلكتروني مرتبط بهذا الحساب." };
  }

  const supabase = await createClient();

  const { error: verifyError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: currentPassword,
  });
  if (verifyError) {
    return { error: "كلمة المرور الحالية غير صحيحة." };
  }

  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) {
    console.error("Unable to update the admin password.", error);
    return { error: "تعذر تغيير كلمة المرور، يرجى المحاولة مرة أخرى." };
  }

  return { success: true };
}
