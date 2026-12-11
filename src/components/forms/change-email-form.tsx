"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Mail } from "lucide-react";

import { changeEmail } from "@/app/dashboard/settings/email-actions";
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
  changeEmailSchema,
  type ChangeEmailFormValues,
} from "@/lib/validations/auth";

import { FieldError } from "./field-error";

export default function ChangeEmailForm({
  currentEmail,
}: {
  currentEmail: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ChangeEmailFormValues>({
    resolver: zodResolver(changeEmailSchema),
    defaultValues: {
      email: "",
      currentPassword: "",
    },
  });

  async function onSubmit(values: ChangeEmailFormValues) {
    const formData = new FormData();
    formData.set("email", values.email);
    formData.set("current_password", values.currentPassword);

    try {
      const result = await changeEmail(formData);
      if (result.error) {
        setError("root", { message: result.error });
        return;
      }

      reset();
      toast(result.message ?? "تم تغيير البريد الإلكتروني بنجاح.");
      router.refresh();
    } catch {
      setError("root", {
        message: "تعذر تغيير البريد الإلكتروني، يرجى المحاولة مرة أخرى.",
      });
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>تغيير البريد الإلكتروني</CardTitle>
        <CardDescription>
          البريد الحالي:{" "}
          <span dir="ltr" className="font-medium text-foreground">
            {currentEmail || "غير متاح"}
          </span>
          <br />
          لازم تكتب كلمة المرور الحالية صح قبل تغيير البريد.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="max-w-md space-y-4"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          <div className="space-y-2">
            <Label htmlFor="new-email">البريد الإلكتروني الجديد</Label>
            <Input
              id="new-email"
              type="email"
              dir="ltr"
              autoComplete="email"
              maxLength={254}
              placeholder="name@example.com"
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.email)}
              {...register("email")}
            />
            <FieldError message={errors.email?.message} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email-current-password">كلمة المرور الحالية</Label>
            <Input
              id="email-current-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              maxLength={1024}
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.currentPassword)}
              {...register("currentPassword")}
            />
            <FieldError message={errors.currentPassword?.message} />
          </div>

          <label className="flex items-center gap-3 text-sm">
            <input
              className="size-4 accent-primary"
              type="checkbox"
              checked={showPassword}
              onChange={(event) => setShowPassword(event.target.checked)}
              disabled={isSubmitting}
            />
            إظهار كلمة المرور
          </label>

          <FieldError message={errors.root?.message} />

          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Mail className="size-4" />
            )}
            تغيير البريد الإلكتروني
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
