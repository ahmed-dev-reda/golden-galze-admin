"use client";

import { useFormContext } from "react-hook-form";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { StoreSettingsFormValues } from "@/lib/validations/store-settings";

import { FieldError } from "../field-error";

/** Welcome copy and the optional store-wide note shown in the storefront. */
export function HomeTextsCard() {
  const {
    register,
    formState: { errors, isSubmitting },
  } = useFormContext<StoreSettingsFormValues>();

  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle>نصوص الصفحة الرئيسية</CardTitle>
        <CardDescription>
          الجملتين دول بيظهروا في أعلى الصفحة الرئيسية للمتجر.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="welcome-message">عنوان الصفحة الرئيسية</Label>
          <Input
            id="welcome-message"
            maxLength={200}
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.welcomeMessage)}
            {...register("welcomeMessage")}
          />
          <FieldError message={errors.welcomeMessage?.message} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="welcome-paragraph">وصف الصفحة الرئيسية</Label>
          <Textarea
            id="welcome-paragraph"
            maxLength={1000}
            rows={3}
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.welcomeParagraph)}
            {...register("welcomeParagraph")}
          />
          <FieldError message={errors.welcomeParagraph?.message} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="store-note">ملاحظة المتجر (اختياري)</Label>
          <Textarea
            id="store-note"
            maxLength={300}
            rows={2}
            placeholder="مثال: التوصيل مجاني للمشتريات فوق 300 جنيه 🎉"
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.storeNote)}
            {...register("storeNote")}
          />
          <FieldError message={errors.storeNote?.message} />
          <p className="text-xs text-muted-foreground">
            الملاحظة بتظهر في شريط أعلى كل صفحات المتجر .
            <br />
            لو عاوز تخفيها سيبها فاضية
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
