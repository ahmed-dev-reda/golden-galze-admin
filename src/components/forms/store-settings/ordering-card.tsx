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

/** Whether orders are accepted and the message shown while the store is closed. */
export function OrderingCard() {
  const { draft, saving, update } = useStoreSettingsForm();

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
            name="ordering_enabled"
            type="checkbox"
            checked={draft.orderingEnabled}
            onChange={(event) => update("orderingEnabled", event.target.checked)}
            disabled={saving}
          />
          استقبال الطلبات مفعّل
        </label>
        <div className="space-y-2">
          <Label htmlFor="store-closed-message">
            رسالة إغلاق المتجر (اختياري)
          </Label>
          <Input
            id="store-closed-message"
            name="store_closed_message"
            value={draft.storeClosedMessage}
            onChange={(event) =>
              update("storeClosedMessage", event.target.value)
            }
            maxLength={300}
            disabled={saving}
          />
        </div>
      </CardContent>
    </Card>
  );
}
