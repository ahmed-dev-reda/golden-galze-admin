"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Loader2, RefreshCw } from "lucide-react";

import { setAllDonutsTodayStock } from "@/app/dashboard/products/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { useAppDispatch } from "@/lib/store";
import { setAllProductStocks } from "@/lib/store/products-slice";
import { stockFormSchema, type StockFormValues } from "@/lib/validations/stock";

import { FieldError } from "@/components/forms/field-error";

export function BulkTodayStockForm({
  productCount,
  businessDate,
}: {
  productCount: number;
  businessDate: string;
}) {
  void productCount;
  void businessDate;

  const router = useRouter();
  const dispatch = useAppDispatch();
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<StockFormValues>({
    resolver: zodResolver(stockFormSchema),
    defaultValues: { quantity: "" },
  });

  async function onSubmit(values: StockFormValues) {
    const quantity = Number(values.quantity);

    try {
      const result = await setAllDonutsTodayStock(quantity);
      if (result.error) {
        setError("root", { message: result.error });
        toast(result.error, "error");
        return;
      }

      toast(`تم تحديث مخزون ${result.updated ?? 0} منتج لليوم.`);
      if (result.updated && result.updated > 0) {
        dispatch(setAllProductStocks(quantity));
      }
      reset({ quantity: "" });
      router.refresh();
    } catch {
      const message = "تعذر تحديث مخزون المنتجات، يرجى المحاولة مرة أخرى.";
      setError("root", { message });
      toast(message, "error");
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border bg-muted/30 p-3"
      noValidate
    >
      <div>
        <p className="text-sm font-semibold">
          تحديث مخزون منتجات النهاردة كلها
        </p>
      </div>
      <div className="mr-auto flex items-center gap-2">
        <Input
          type="number"
          min={0}
          step="any"
          inputMode="decimal"
          aria-label="كمية مخزون اليوم لكل المنتجات"
          placeholder="الكمية"
          disabled={isSubmitting}
          aria-invalid={Boolean(errors.quantity)}
          className="h-9 w-28 text-center"
          {...register("quantity")}
        />
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <RefreshCw className="size-4" />
          )}
          تطبيق على الكل
        </Button>
      </div>
      <FieldError message={errors.quantity?.message} />
      <FieldError message={errors.root?.message} />
    </form>
  );
}
