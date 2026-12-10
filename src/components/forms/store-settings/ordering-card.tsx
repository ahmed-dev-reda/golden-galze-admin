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

/** Whether orders are accepted and the message shown while the store is closed. */
export function OrderingCard() {
  const {
    register,
    formState: { errors, isSubmitting },
  } = useFormContext<StoreSettingsFormValues>();

  return (
    <Card>
      <CardHeader>
        <CardTitle>إتاحة استقبال الطلبات</CardTitle>
        <CardDescription>
          يمكنك إيقاف استقبال الطلبات مؤقتًا مع عرض رسالة للعملاء.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <label className="flex items-center gap-3 text-sm">
          <input
            className="size-4 accent-primary"
            type="checkbox"
            disabled={isSubmitting}
            {...register("orderingEnabled")}
          />
          استقبال الطلبات مفعّل
        </label>
        <div className="space-y-2">
          <Label htmlFor="store-closed-message">
            رسالة إغلاق المتجر (اختياري)
          </Label>
          <Input
            id="store-closed-message"
            maxLength={300}
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.storeClosedMessage)}
            {...register("storeClosedMessage")}
          />
          <FieldError message={errors.storeClosedMessage?.message} />
        </div>
      </CardContent>
    </Card>
  );
}
