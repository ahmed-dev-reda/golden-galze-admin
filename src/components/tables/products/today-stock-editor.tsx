"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { setDonutTodayStock } from "@/app/dashboard/products/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { numericValue } from "@/lib/order-format";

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
  const router = useRouter();
  const { toast } = useToast();
  const startingStock = numericValue(initialStock);
  const [value, setValue] = useState(
    startingStock === null ? "" : String(startingStock),
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [savedStock, setSavedStock] = useState(startingStock);
  const [justSaved, setJustSaved] = useState(false);

  const displayStock = savedStock;
  const unset = displayStock === null;
  const soldOut = !unset && displayStock <= 0;

  async function save() {
    if (pending) return;
    const quantity = numericValue(value);
    if (value.trim() === "" || quantity === null || quantity < 0) {
      const message = "أدخل كمية صحيحة غير سالبة (يمكنك إدخال صفر).";
      setError(message);
      toast(message, "error");
      return;
    }

    setPending(true);
    setError("");
    setJustSaved(false);
    try {
      const result = await setDonutTodayStock(productId, quantity);
      if (result.error) {
        setError(result.error);
        toast(result.error, "error");
        return;
      }
      if (result.todayStock !== undefined) {
        setSavedStock(result.todayStock);
        setValue(String(result.todayStock));
      }
      setJustSaved(true);
      toast("تم حفظ كمية اليوم بنجاح.");
      router.refresh();
    } catch {
      const message = "تعذر حفظ الكمية، يرجى المحاولة مرة أخرى.";
      setError(message);
      toast(message, "error");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex min-w-[190px] flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <Input
          type="number"
          min={0}
          step="any"
          inputMode="decimal"
          aria-label="الكمية المتاحة اليوم"
          value={value}
          disabled={pending}
          onChange={(event) => {
            setValue(event.currentTarget.value);
            setError("");
            setJustSaved(false);
          }}
          className="h-9 w-20 text-center"
          placeholder="—"
        />
        <Button
          type="button"
          size="sm"
          disabled={pending}
          onClick={() => void save()}
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : "حفظ"}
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
       اللي لسه باقي: {unset ? "—" : displayStock} · اللي اتباع: {soldToday}
      </p>
      <p className="text-[11px] text-muted-foreground">
        تاريخ المخزون: <span dir="ltr">{businessDate}</span> (القاهرة)
      </p>
      {justSaved && (
        <span role="status" className="text-[11px] text-emerald-700">
          تم الحفظ
        </span>
      )}
      {error && (
        <span role="alert" className="text-[11px] text-destructive">
          {error}
        </span>
      )}
    </div>
  );
}
