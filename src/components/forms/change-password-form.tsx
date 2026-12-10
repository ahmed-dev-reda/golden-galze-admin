"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound, Loader2 } from "lucide-react";

import { changePassword } from "@/app/dashboard/settings/password-actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toast";
import {
  changePasswordSchema,
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  type ChangePasswordFormValues,
} from "@/lib/validations/auth";

import { FieldError } from "./field-error";

export default function ChangePasswordForm() {
  const { toast } = useToast();
  const [showPasswords, setShowPasswords] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  async function onSubmit(values: ChangePasswordFormValues) {
    const formData = new FormData();
    formData.set("current_password", values.currentPassword);
    formData.set("new_password", values.newPassword);
    formData.set("confirm_password", values.confirmPassword);

    try {
      const result = await changePassword(formData);
      if (result.error) {
        setError("root", { message: result.error });
        return;
      }

      reset();
      toast("تم تغيير كلمة المرور بنجاح.");
    } catch {
      setError("root", {
        message: "تعذر تغيير كلمة المرور، يرجى المحاولة مرة أخرى.",
      });
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>تغيير كلمة المرور</CardTitle>
        <CardDescription>
          كلمة المرور دي بتاعة حساب الأدمن اللي داخل بيه دلوقتي.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="max-w-md space-y-4"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          <div className="space-y-2">
            <Label htmlFor="current-password">كلمة المرور الحالية</Label>
            <Input
              id="current-password"
              type={showPasswords ? "text" : "password"}
              autoComplete="current-password"
              maxLength={1024}
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.currentPassword)}
              {...register("currentPassword")}
            />
            <FieldError message={errors.currentPassword?.message} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="new-password">كلمة المرور الجديدة</Label>
            <Input
              id="new-password"
              type={showPasswords ? "text" : "password"}
              autoComplete="new-password"
              minLength={MIN_PASSWORD_LENGTH}
              maxLength={MAX_PASSWORD_LENGTH}
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.newPassword)}
              {...register("newPassword")}
            />
            <FieldError message={errors.newPassword?.message} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirm-password">تأكيد كلمة المرور الجديدة</Label>
            <Input
              id="confirm-password"
              type={showPasswords ? "text" : "password"}
              autoComplete="new-password"
              minLength={MIN_PASSWORD_LENGTH}
              maxLength={MAX_PASSWORD_LENGTH}
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.confirmPassword)}
              {...register("confirmPassword")}
            />
            <FieldError message={errors.confirmPassword?.message} />
          </div>

          <label className="flex items-center gap-3 text-sm">
            <input
              className="size-4 accent-primary"
              type="checkbox"
              checked={showPasswords}
              onChange={(event) => setShowPasswords(event.target.checked)}
              disabled={isSubmitting}
            />
            إظهار كلمة المرور
          </label>

          <FieldError message={errors.root?.message} />

          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <KeyRound className="size-4" />
            )}
            تغيير كلمة المرور
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
