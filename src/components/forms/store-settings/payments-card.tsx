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

/** Cash on delivery and InstaPay settings. */
export function PaymentsCard() {
  const { draft, saving, update } = useStoreSettingsForm();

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
            name="cash_on_delivery_enabled"
            type="checkbox"
            checked={draft.cashEnabled}
            onChange={(event) => update("cashEnabled", event.target.checked)}
            disabled={saving}
          />
          الدفع عند الاستلام
        </label>
        <label className="flex items-center gap-3 text-sm">
          <input
            className="size-4 accent-primary"
            name="instapay_enabled"
            type="checkbox"
            checked={draft.instapayEnabled}
            onChange={(event) =>
              update("instapayEnabled", event.target.checked)
            }
            disabled={saving}
          />
          تفعيل InstaPay
        </label>
        <div className="space-y-2">
          <Label htmlFor="instapay-account">رقم أو بيانات حساب InstaPay</Label>
          <Input
            id="instapay-account"
            name="instapay_account"
            value={draft.instapayAccount}
            onChange={(event) => update("instapayAccount", event.target.value)}
            maxLength={200}
            required={draft.instapayEnabled}
            disabled={saving}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="instapay-payment-link">
            رابط الدفع InstaPay (اختياري)
          </Label>
          <Input
            id="instapay-payment-link"
            name="instapay_payment_link"
            type="text"
            inputMode="url"
            dir="ltr"
            placeholder="https://ipn.eg/S/..."
            value={draft.instapayPaymentLink}
            onChange={(event) =>
              update("instapayPaymentLink", event.target.value)
            }
            maxLength={2048}
            disabled={saving}
          />
          <p className="text-xs text-muted-foreground">
            انسخه من تطبيق InstaPay (البروفايل ← مشاركة رابط الدفع) عشان العميل
            يفتح الحساب مباشرة.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
