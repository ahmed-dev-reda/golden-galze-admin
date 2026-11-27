"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RefreshCw } from "lucide-react";
import { setAllDonutsTodayStock } from "@/app/dashboard/products/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { numericValue } from "@/lib/order-format";

export function BulkTodayStockForm({
  productCount,
  businessDate,
  onUpdated,
}: {
  productCount: number;
  businessDate: string;
  onUpdated?: (stock: number) => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function submit() {
    if (pending) return;
    const quantity = numericValue(value);
    if (value.trim() === "" || quantity === null || quantity < 0) {
      const message = "أدخل كمية صحيحة غير سالبة لتطبيقها على كل المنتجات.";
      setError(message);
      toast(message, "error");
      return;
    }

    startTransition(async () => {
      setError("");
      const result = await setAllDonutsTodayStock(quantity);
      if (result.error) {
        setError(result.error);
        toast(result.error, "error");
        return;
      }
      toast(`تم تحديث مخزون ${result.updated ?? 0} منتج لليوم.`);
      setValue("");
      if (result.updated && result.updated > 0) onUpdated?.(quantity);
      router.refresh();
    });
  }

  return (
    <div className="mb-4 flex flex-wrap items-end gap-3 rounded-lg border bg-muted/30 p-3">
      <div>
        <p className="text-sm font-semibold">
          تحديث مخزون منتجات النهاردة كلها
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {productCount} منتج · تاريخ <span dir="ltr">{businessDate}</span>{" "}
          (القاهرة) — الكمية تُطبق على الجميع وتحل محل الكمية الحالية.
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
          value={value}
          disabled={pending}
          onChange={(event) => {
            setValue(event.target.value);
            setError("");
          }}
          className="h-9 w-28 text-center"
        />
        <Button type="button" disabled={pending} onClick={submit}>
          {pending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <RefreshCw className="size-4" />
          )}
          تطبيق على الكل
        </Button>
      </div>
      {error && (
        <p role="alert" className="w-full text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
