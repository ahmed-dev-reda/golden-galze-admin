"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { saveStoreSettings } from "@/app/dashboard/settings/actions";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import type { StoreSettings } from "@/lib/store-settings";
import { ContactCard } from "./store-settings/contact-card";
import { DeliveryCard } from "./store-settings/delivery-card";
import { HomeTextsCard } from "./store-settings/home-texts-card";
import { OrderingCard } from "./store-settings/ordering-card";
import { PaymentsCard } from "./store-settings/payments-card";
import { SocialLinksCard } from "./store-settings/social-links-card";
import { WorkingDaysCard } from "./store-settings/working-days-card";
import {
  StoreSettingsFormContext,
  draftToSettings,
  toDraft,
  type StoreSettingsDraft,
} from "./store-settings/store-settings-context";

export default function StoreSettingsForm({
  initialSettings,
}: {
  initialSettings: StoreSettings;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [savedSettings, setSavedSettings] = useState(() =>
    draftToSettings(toDraft(initialSettings)),
  );
  const [draft, setDraft] = useState<StoreSettingsDraft>(() =>
    toDraft(initialSettings),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const normalizedDraft = useMemo(() => draftToSettings(draft), [draft]);
  const isDirty = useMemo(
    () =>
      JSON.stringify(normalizedDraft) !== JSON.stringify(savedSettings),
    [normalizedDraft, savedSettings],
  );

  function update<K extends keyof StoreSettingsDraft>(
    key: K,
    value: StoreSettingsDraft[K],
  ) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    setSaving(true);
    setError("");

    try {
      const result = await saveStoreSettings(new FormData(event.currentTarget));
      if (result.error) {
        setError(result.error);
        toast(result.error, "error");
        return;
      }

      const normalized = draftToSettings(draft);
      setSavedSettings(normalized);
      setDraft(toDraft(normalized));
      toast("تم حفظ إعدادات المتجر بنجاح.");
      router.refresh();
    } catch {
      const message = "تعذر حفظ إعدادات المتجر، يرجى المحاولة مرة أخرى.";
      setError(message);
      toast(message, "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <StoreSettingsFormContext.Provider
      value={{ draft, saving, error, setError, update }}
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <HomeTextsCard />
          <ContactCard />
          <SocialLinksCard />
          <PaymentsCard />
          <OrderingCard />
          <DeliveryCard />
          <WorkingDaysCard />
        </div>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" disabled={saving || !isDirty}>
          {saving ? "جارٍ الحفظ..." : "حفظ الإعدادات"}
        </Button>
      </form>
    </StoreSettingsFormContext.Provider>
  );
}
