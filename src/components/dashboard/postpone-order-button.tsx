"use client";

import { useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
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

  const {
    clearErrors,
    control,
    formState: { errors },
    reset,
    setError,
  } = useForm<PostponeFormValues>({
    resolver: zodResolver(postponeFormSchema),
    mode: "onChange",
    defaultValues: { deliveryDate: "" },
  });

  if (options.length === 0) return null;

  function postpone(next: string, previous: string) {
    if (pending || !next) return;

    const parsed = postponeFormSchema.safeParse({ deliveryDate: next });
    if (!parsed.success) {
      reset({ deliveryDate: previous });
      setError("deliveryDate", { message: firstZodError(parsed.error) });
      toast(firstZodError(parsed.error), "error");
      return;
    }
    clearErrors("deliveryDate");

    startTransition(async () => {
      const result = await postponeOrderDelivery(
        orderId,
        parsed.data.deliveryDate,
      );
      if (result.error) {
        // Put the select back on the last value the server accepted.
        reset({ deliveryDate: previous });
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
          <Controller
            control={control}
            name="deliveryDate"
            render={({ field }) => (
              <Select
                dir="rtl"
                value={field.value}
                disabled={pending}
                onValueChange={(next) => {
                  const previous = field.value;
                  field.onChange(next);
                  postpone(next, previous);
                }}
              >
                <SelectTrigger
                  size="sm"
                  aria-label="تاريخ تأجيل الطلب"
                  aria-invalid={Boolean(errors.deliveryDate)}
                  className="min-w-48"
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
            )}
          />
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
