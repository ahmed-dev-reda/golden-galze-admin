"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { CalendarClock, Loader2 } from "lucide-react";

import { postponeOrderDelivery } from "@/app/dashboard/orders/actions";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import {
  postponeFormSchema,
  type PostponeFormValues,
} from "@/lib/validations/order";
import { firstZodError } from "@/lib/validations/utils";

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
  const [pending, startTransition] = useTransition();

  const { register, formState: { errors } } = useForm<PostponeFormValues>({
    resolver: zodResolver(postponeFormSchema),
    defaultValues: { deliveryDate: options[0]?.value ?? "" },
  });

  if (options.length === 0) return null;

  function postpone(next: string) {
    if (pending || !next) return;

    const parsed = postponeFormSchema.safeParse({ deliveryDate: next });
    if (!parsed.success) {
      toast(firstZodError(parsed.error), "error");
      return;
    }

    startTransition(async () => {
      const result = await postponeOrderDelivery(
        orderId,
        parsed.data.deliveryDate,
      );
      if (result.error) {
        toast(result.error, "error");
        return;
      }
      setOpen(false);
      toast("تم تأجيل الطلب.");
      router.refresh();
    });
  }

  const dateField = register("deliveryDate");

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
            disabled={pending}
            className="h-9 cursor-pointer rounded-md border border-input bg-background px-2 text-xs font-semibold disabled:cursor-wait disabled:opacity-60"
            {...dateField}
            onChange={(event) => {
              void dateField.onChange(event);
              postpone(event.target.value);
            }}
          >
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {errors.deliveryDate && (
            <span role="alert" className="text-xs text-destructive">
              {errors.deliveryDate.message}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
