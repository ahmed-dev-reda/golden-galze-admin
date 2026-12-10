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
import type { StoreSettingsFormValues } from "@/lib/validations/store-settings";

import { FieldError } from "../field-error";

/** Cash on delivery and InstaPay settings. */
export function PaymentsCard() {
  const {
    register,
    formState: { errors, isSubmitting },
  } = useFormContext<StoreSettingsFormValues>();

  return (
    <Card>
      <CardHeader>
        <CardTitle>طرق الدفع</CardTitle>
        <CardDescription>
          فعّل طرق الدفع المتاحة للعملاء. لا يُعد رفع الإيصال تأكيدًا للدفع.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <label className="flex items-center gap-3 text-sm">
          <input
            className="size-4 accent-primary"
            type="checkbox"
            disabled={isSubmitting}
            {...register("cashEnabled")}
          />
          الدفع عند الاستلام
        </label>
        <label className="flex items-center gap-3 text-sm">
          <input
            className="size-4 accent-primary"
            type="checkbox"
            disabled={isSubmitting}
            {...register("instapayEnabled")}
          />
          تفعيل InstaPay
        </label>
        <div className="space-y-2">
          <Label htmlFor="instapay-account">رقم أو بيانات حساب InstaPay</Label>
          <Input
            id="instapay-account"
            maxLength={200}
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.instapayAccount)}
            {...register("instapayAccount")}
          />
          <FieldError message={errors.instapayAccount?.message} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="instapay-payment-link">
            رابط الدفع InstaPay (اختياري)
          </Label>
          <Input
            id="instapay-payment-link"
            type="text"
            inputMode="url"
            dir="ltr"
            placeholder="https://ipn.eg/S/..."
            maxLength={2048}
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.instapayPaymentLink)}
            {...register("instapayPaymentLink")}
          />
          <FieldError message={errors.instapayPaymentLink?.message} />
          <p className="text-xs text-muted-foreground">
            انسخه من تطبيق InstaPay (البروفايل ← مشاركة رابط الدفع) عشان العميل
            يفتح الحساب مباشرة.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
