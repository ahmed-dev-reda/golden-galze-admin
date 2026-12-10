"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { setDonutTodayStock } from "@/app/dashboard/products/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { numericValue } from "@/lib/order-format";
import { useAppDispatch, useAppSelector } from "@/lib/store";
import { setProductStock } from "@/lib/store/products-slice";
import { stockFormSchema, type StockFormValues } from "@/lib/validations/stock";

import { FieldError } from "@/components/forms/field-error";

export function TodayStockEditor({
  productId,
  initialStock,
  soldToday = 0,
  businessDate,
}: {
  productId: string;
  initialStock: number | string | null;
  soldToday?: number;
  businessDate: string;
}) {
  void businessDate;

  const router = useRouter();
  const dispatch = useAppDispatch();
  const { toast } = useToast();

  const storedStock = useAppSelector(
    (state) =>
      state.products.items.find((donut) => donut.id === productId)?.today_stock,
  );
  const currentStock = storedStock === undefined ? initialStock : storedStock;
  const numericStock = numericValue(currentStock);
  const unset = numericStock === null;
  const soldOut = !unset && numericStock <= 0;

  // `justSaved` is only the transient "saved" indicator shown under the input.
  const [justSaved, setJustSaved] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<StockFormValues>({
    resolver: zodResolver(stockFormSchema),
    defaultValues: {
      quantity: numericStock === null ? "" : String(numericStock),
    },
  });

  useEffect(() => {
    reset({ quantity: numericStock === null ? "" : String(numericStock) });
  }, [numericStock, reset]);

  const quantityField = register("quantity");

  async function onSubmit(values: StockFormValues) {
    const quantity = Number(values.quantity);

    try {
      const result = await setDonutTodayStock(productId, quantity);
      if (result.error) {
        setError("root", { message: result.error });
        toast(result.error, "error");
        return;
      }

      if (result.todayStock !== undefined) {
        dispatch(setProductStock({ productId, stock: result.todayStock }));
      }
      setJustSaved(true);
      toast("تم حفظ كمية اليوم بنجاح.");
      router.refresh();
    } catch {
      const message = "تعذر حفظ الكمية، يرجى المحاولة مرة أخرى.";
      setError("root", { message });
      toast(message, "error");
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex min-w-[190px] flex-col gap-1.5"
      noValidate
    >
      <div className="flex items-center gap-2">
        <Input
          type="number"
          min={0}
          step="any"
          inputMode="decimal"
          aria-label="الكمية المتاحة اليوم"
          disabled={isSubmitting}
          aria-invalid={Boolean(errors.quantity)}
          className="h-9 w-20 text-center"
          placeholder="—"
          {...quantityField}
          onChange={(event) => {
            void quantityField.onChange(event);
            clearErrors("root");
            setJustSaved(false);
          }}
        />
        <Button type="submit" size="sm" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : "حفظ"}
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-1">
        {unset ? (
          <Badge
            variant="outline"
            className="border-amber-500/60 text-amber-700"
          >
            لم يُحدد مخزون اليوم
          </Badge>
        ) : soldOut ? (
          <Badge variant="destructive">نفدت الكمية</Badge>
        ) : (
          <Badge variant="secondary">متوفر</Badge>
        )}
      </div>

      <p className="text-[11px] text-muted-foreground">
        اللي لسه باقي: {unset ? "—" : numericStock} · اللي اتباع: {soldToday}
      </p>

      {justSaved && (
        <span role="status" className="text-[11px] text-emerald-700">
          تم الحفظ
        </span>
      )}
      <FieldError message={errors.quantity?.message} />
      <FieldError message={errors.root?.message} />
    </form>
  );
}
