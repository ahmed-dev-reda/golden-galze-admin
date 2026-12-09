"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { updateOrderStatus } from "@/app/dashboard/orders/actions";
import { useToast } from "@/components/ui/toast";
import { ORDER_STATUS_OPTIONS, statusLabel } from "@/lib/order-format";

/**
 * A status select that saves as soon as the admin picks an option.
 * The option list keeps the known statuses plus whatever value is stored,
 * so an unexpected database value is never shown as an empty select.
 */
export function OrderStatusControl({
  orderId,
  status,
}: {
  orderId: string;
  status: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const current = status.trim().toUpperCase();
  const [value, setValue] = useState(current);
  const [saved, setSaved] = useState(current);
  const [pending, startTransition] = useTransition();

  const options = Array.from(
    new Set([...ORDER_STATUS_OPTIONS, current].filter(Boolean)),
  );

  function update(next: string) {
    if (pending || next === saved) return;

    const previous = saved;
    setValue(next);
    setSaved(next);

    startTransition(async () => {
      const result = await updateOrderStatus(orderId, next);
      if (result.error) {
        setValue(previous);
        setSaved(previous);
        toast(result.error, "error");
        return;
      }
      toast(`تم تغيير حالة الطلب إلى ${statusLabel(next)}.`);
      router.refresh();
    });
  }

  return (
    <div className="flex items-center justify-center gap-2">
      <select
        dir="rtl"
        aria-label="حالة الطلب"
        value={value}
        disabled={pending}
        onChange={(event) => update(event.target.value)}
        className="h-9 cursor-pointer rounded-md border border-input bg-background px-2 text-xs font-semibold disabled:cursor-wait disabled:opacity-60"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {statusLabel(option)}
          </option>
        ))}
      </select>
      {pending && (
        <Loader2 className="size-4 animate-spin text-muted-foreground" />
      )}
    </div>
  );
}
