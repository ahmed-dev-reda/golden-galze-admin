"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { FormProvider, useForm } from "react-hook-form";

import { saveStoreSettings } from "@/app/dashboard/settings/actions";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import type { StoreSettings } from "@/lib/store-settings";
import {
  storeSettingsFormSchema,
  toStoreSettingsFormValues,
  type StoreSettingsFormValues,
} from "@/lib/validations/store-settings";

import { ContactCard } from "./store-settings/contact-card";
import { DeliveryCard } from "./store-settings/delivery-card";
import { HomeTextsCard } from "./store-settings/home-texts-card";
import { OrderingCard } from "./store-settings/ordering-card";
import { PaymentsCard } from "./store-settings/payments-card";
import { SocialLinksCard } from "./store-settings/social-links-card";
import { WorkingDaysCard } from "./store-settings/working-days-card";

export default function StoreSettingsForm({
  initialSettings,
}: {
  initialSettings: StoreSettings;
}) {
  const router = useRouter();
  const { toast } = useToast();

  const form = useForm<StoreSettingsFormValues>({
    resolver: zodResolver(storeSettingsFormSchema),
    defaultValues: toStoreSettingsFormValues(initialSettings),
  });

  const {
    handleSubmit,
    reset,
    formState: { isSubmitting, isDirty, errors },
  } = form;

  async function onSubmit(values: StoreSettingsFormValues) {
    try {
      const result = await saveStoreSettings(values);
      if (result.error) {
        toast(result.error, "error");
        return;
      }

      reset(values);
      toast("تم حفظ إعدادات المتجر بنجاح.");
      router.refresh();
    } catch {
      toast("تعذر حفظ إعدادات المتجر، يرجى المحاولة مرة أخرى.", "error");
    }
  }

  return (
    <FormProvider {...form}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
        <div className="grid gap-6 lg:grid-cols-2">
          <HomeTextsCard />
          <ContactCard />
          <SocialLinksCard />
          <PaymentsCard />
          <OrderingCard />
          <DeliveryCard />
          <WorkingDaysCard />
        </div>

        {errors.root?.message && (
          <p role="alert" className="text-sm text-destructive">
            {errors.root.message}
          </p>
        )}
        <Button type="submit" disabled={isSubmitting || !isDirty}>
          {isSubmitting ? "جارٍ الحفظ..." : "حفظ الإعدادات"}
        </Button>
      </form>
    </FormProvider>
  );
}
