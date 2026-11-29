"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { updateOrderStatus } from "@/app/dashboard/orders/actions";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { ORDER_STATUS_OPTIONS, statusLabel } from "@/lib/order-format";

export function OrderStatusControl({
  orderId,
  status,
}: {
  orderId: string;
  status: string;
}) {
  const [value, setValue] = useState(status);
  const [pending, startTransition] = useTransition();
  const { toast } = useToast();

  function save() {
    startTransition(async () => {
      const result = await updateOrderStatus(orderId, value);
      if (result.error) {
        toast(result.error, "error");
        return;
      }
      toast("تم تحديث حالة الطلب بنجاح.");
    });
  }

  return (
    <div className="flex items-center justify-end gap-2">
      <select
        dir="rtl"
        aria-label="حالة الطلب"
        value={value}
        disabled={pending}
        onChange={(event) => setValue(event.target.value)}
        className="h-9 rounded-md border border-input bg-background px-2 text-xs disabled:opacity-60"
      >
        {Array.from(new Set([...ORDER_STATUS_OPTIONS, status].filter(Boolean))).map(
          (option) => (
            <option key={option} value={option}>
              {statusLabel(option)}
            </option>
          ),
        )}
      </select>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={pending || value === status}
        onClick={save}
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : "تحديث"}
      </Button>
    </div>
  );
}
