"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useStoreSettingsForm } from "./store-settings-context";

/** Phone numbers shown in the storefront. */
export function ContactCard() {
  const { draft, saving, update } = useStoreSettingsForm();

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
            name="store_phone"
            type="tel"
            dir="ltr"
            value={draft.storePhone}
            onChange={(event) => update("storePhone", event.target.value)}
            disabled={saving}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="whatsapp-phone">رقم WhatsApp</Label>
          <Input
            id="whatsapp-phone"
            name="whatsapp_phone"
            type="tel"
            dir="ltr"
            value={draft.whatsappPhone}
            onChange={(event) => update("whatsappPhone", event.target.value)}
            disabled={saving}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="alternate-contact-phone">
            رقم تواصل بديل (اختياري)
          </Label>
          <Input
            id="alternate-contact-phone"
            name="alternate_contact_phone"
            type="tel"
            dir="ltr"
            value={draft.alternateContactPhone}
            onChange={(event) =>
              update("alternateContactPhone", event.target.value)
            }
            disabled={saving}
          />
        </div>
      </CardContent>
    </Card>
  );
}
