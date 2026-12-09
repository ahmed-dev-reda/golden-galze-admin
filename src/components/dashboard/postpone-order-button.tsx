"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, Loader2 } from "lucide-react";

import { postponeOrderDelivery } from "@/app/dashboard/orders/actions";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

export type PostponeOption = {
  value: string;
  label: string;
};

/**
 * "تأجيل الطلب" button. It reveals a select with tomorrow / day after
 * (labelled with the Arabic day name and date) and saves on selection.
 */
export function PostponeOrderButton({
  orderId,
  options,
}: {
  orderId: string;
  options: PostponeOption[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(options[0]?.value ?? "");
  const [pending, startTransition] = useTransition();

  if (options.length === 0) return null;

  function postpone(next: string) {
    if (pending || !next) return;
    startTransition(async () => {
      const result = await postponeOrderDelivery(orderId, next);
      if (result.error) {
        toast(result.error, "error");
        return;
      }
      setOpen(false);
      toast("تم تأجيل الطلب.");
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
        disabled={pending}
        onClick={() => setOpen((current) => !current)}
      >
        {pending ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <CalendarClock className="size-4" />
        )}
        تأجيل الطلب
      </Button>

      {open && (
        <div className="flex flex-wrap items-center justify-end gap-2">
          <span className="text-xs text-muted-foreground">التأجيل إلى</span>
          <select
            dir="rtl"
            aria-label="تاريخ تأجيل الطلب"
            value={value}
            disabled={pending}
            onChange={(event) => {
              setValue(event.target.value);
              postpone(event.target.value);
            }}
            className="h-9 cursor-pointer rounded-md border border-input bg-background px-2 text-xs font-semibold disabled:cursor-wait disabled:opacity-60"
          >
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
