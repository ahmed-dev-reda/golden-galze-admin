"use client";

import { useRef, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { updateOrderStatus } from "@/app/dashboard/orders/actions";
import { useToast } from "@/components/ui/toast";
import { ORDER_STATUS_OPTIONS, statusLabel } from "@/lib/order-format";
import {
  orderStatusFormSchema,
  type OrderStatusFormValues,
} from "@/lib/validations/order";
import { firstZodError } from "@/lib/validations/utils";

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
  // The last value confirmed by the server, kept in a ref so it never needs
  // its own render state.
  const savedRef = useRef(current);
  const [pending, startTransition] = useTransition();

  const { register, reset } = useForm<OrderStatusFormValues>({
    resolver: zodResolver(orderStatusFormSchema),
    defaultValues: { status: current },
  });

  const options = Array.from(
    new Set([...ORDER_STATUS_OPTIONS, current].filter(Boolean)),
  );

  function update(next: string) {
    if (pending || next === savedRef.current) return;

    const parsed = orderStatusFormSchema.safeParse({ status: next });
    if (!parsed.success) {
      reset({ status: savedRef.current });
      toast(firstZodError(parsed.error), "error");
      return;
    }

    const previous = savedRef.current;
    savedRef.current = parsed.data.status;

    startTransition(async () => {
      const result = await updateOrderStatus(orderId, parsed.data.status);
      if (result.error) {
        savedRef.current = previous;
        reset({ status: previous });
        toast(result.error, "error");
        return;
      }
      toast(`تم تغيير حالة الطلب إلى ${statusLabel(parsed.data.status)}.`);
      router.refresh();
    });
  }

  const statusField = register("status");

  return (
    <div className="flex items-center justify-center gap-2">
      <select
        dir="rtl"
        aria-label="حالة الطلب"
        disabled={pending}
        className="h-9 cursor-pointer rounded-md border border-input bg-background px-2 text-xs font-semibold disabled:cursor-wait disabled:opacity-60"
        {...statusField}
        onChange={(event) => {
          void statusField.onChange(event);
          update(event.target.value);
        }}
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
