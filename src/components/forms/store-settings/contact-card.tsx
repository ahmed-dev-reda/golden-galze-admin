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

/** Phone numbers shown in the storefront. */
export function ContactCard() {
  const {
    register,
    formState: { errors, isSubmitting },
  } = useFormContext<StoreSettingsFormValues>();

  return (
    <Card>
      <CardHeader>
        <CardTitle>بيانات التواصل</CardTitle>
        <CardDescription>
          تظهر أرقام التواصل المضافة في واجهة المتجر.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="store-phone">رقم المتجر</Label>
          <Input
            id="store-phone"
            type="tel"
            dir="ltr"
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.storePhone)}
            {...register("storePhone")}
          />
          <FieldError message={errors.storePhone?.message} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="whatsapp-phone">رقم WhatsApp</Label>
          <Input
            id="whatsapp-phone"
            type="tel"
            dir="ltr"
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.whatsappPhone)}
            {...register("whatsappPhone")}
          />
          <FieldError message={errors.whatsappPhone?.message} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="alternate-contact-phone">
            رقم تواصل بديل (اختياري)
          </Label>
          <Input
            id="alternate-contact-phone"
            type="tel"
            dir="ltr"
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.alternateContactPhone)}
            {...register("alternateContactPhone")}
          />
          <FieldError message={errors.alternateContactPhone?.message} />
        </div>
      </CardContent>
    </Card>
  );
}
