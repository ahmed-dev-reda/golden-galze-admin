"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, Loader2 } from "lucide-react";

import { postponeOrderDelivery } from "@/app/dashboard/orders/actions";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { addDaysToDate } from "@/lib/business-date";
import { deliveryDateLabel } from "@/lib/order-format";

const DAY_OFFSETS = [1, 2, 3] as const;
const DAY_LABELS = ["بعد يوم", "بعد يومين", "بعد ٣ أيام"] as const;

/**
 * "تأجيل الطلب" button. It reveals a select with the three days that follow
 * the order's own delivery date (not today) and saves on selection.
 */
export function PostponeOrderButton({
  orderId,
  deliveryDate,
}: {
  orderId: string;
  deliveryDate: string | null;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState("");
  const [pending, startTransition] = useTransition();

  const options = deliveryDate
    ? DAY_OFFSETS.map((offset, index) => {
        const value = addDaysToDate(deliveryDate, offset);
        return {
          value,
          label: `${DAY_LABELS[index]} – ${deliveryDateLabel(value)}`,
        };
      })
    : [];

  function postpone(next: string) {
    if (pending || !next) return;

    startTransition(async () => {
      const result = await postponeOrderDelivery(orderId, next);
      if (result.error) {
        // Clear the choice so the same day can be retried.
        setSelected("");
        toast(result.error, "error");
        return;
      }
      setOpen(false);
      setSelected("");
      toast(
        result.deliveryDate
          ? `تم تأجيل الطلب إلى ${deliveryDateLabel(result.deliveryDate)}.`
          : "تم تأجيل الطلب.",
      );
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <Button
        type="button"
        size="sm"
        variant="outline"
        aria-expanded={open}
        disabled={pending || !deliveryDate}
        title={
          deliveryDate
            ? "تأجيل تاريخ استلام الطلب"
            : "الطلب من غير تاريخ استلام محدد"
        }
        onClick={() => setOpen((current) => !current)}
      >
        {pending ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <CalendarClock className="size-4" />
        )}
        تأجيل الطلب
      </Button>

      {open && deliveryDate && (
        <div className="flex flex-wrap items-center justify-end gap-2">
          <span className="text-xs text-muted-foreground">
            بعد {deliveryDateLabel(deliveryDate)}
          </span>
          <Select
            dir="rtl"
            value={selected}
            disabled={pending}
            onValueChange={(next) => {
              setSelected(next);
              postpone(next);
            }}
          >
            <SelectTrigger
              size="sm"
              aria-label="تاريخ تأجيل الطلب"
              className="min-w-52"
            >
              <SelectValue placeholder="اختر اليوم" />
            </SelectTrigger>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </div>
  );
}
