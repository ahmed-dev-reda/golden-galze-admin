"use server";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";

import { requireAdmin } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";
import { changeEmailSchema } from "@/lib/validations/auth";
import { firstZodError } from "@/lib/validations/utils";

type ChangeEmailResult = {
  error?: string;
  success?: boolean;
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

function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !secretKey) {
    throw new Error("Missing Supabase admin environment variables.");
  }

  return createSupabaseClient(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}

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
    return {
      error: "لا يوجد بريد إلكتروني مرتبط بهذا الحساب.",
    };
  }

  if (parsed.data.email.toLowerCase() === user.email.toLowerCase()) {
    return {
      error: "البريد الإلكتروني الجديد مطابق للبريد الحالي.",
    };
  }

  // Verify the current password without changing the admin session.
  const supabase = await createClient();

  const { error: verifyError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: parsed.data.currentPassword,
  });

  if (verifyError) {
    return {
      error: "كلمة المرور الحالية غير صحيحة.",
    };
  }

  // Update email directly using the Admin API.
  const supabaseAdmin = createAdminClient();

  const { error } = await supabaseAdmin.auth.admin.updateUserById(user.id, {
    email: parsed.data.email,
    email_confirm: true,
  });

  if (error) {
    console.error("Unable to update the admin email.", error);

    return {
      error: emailErrorMessage(error.code, error.message),
    };
  }

  return {
    success: true,
    message: "تم تغيير البريد الإلكتروني بنجاح.",
  };
}
