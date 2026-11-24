"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { setDonutTodayStock } from "@/app/dashboard/products/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export function TodayStockEditor({
  productId,
  initialStock,
  todayStock,
  todayDate,
}: {
  productId: string;
  initialStock: number | null;
  todayStock: number;
  todayDate: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(String(initialStock ?? 0));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [savedStock, setSavedStock] = useState(initialStock);

  const isCurrent = todayStock > 0;
  const displayStock = savedStock ?? initialStock;

  async function save() {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const result = await setDonutTodayStock(productId, Number(value));
      if (result.error) {
        setError(result.error);
        return;
      }
      if (result.todayStock !== undefined) {
        setSavedStock(result.todayStock);
        setValue(String(result.todayStock));
      }
      router.refresh();
    } catch {
      setError("تعذر حفظ الكمية، يرجى المحاولة مرة أخرى.");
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
          step={1}
          inputMode="numeric"
          aria-label="الكمية المتاحة اليوم"
          value={value}
          onChange={(event) => setValue(event.currentTarget.value)}
          className="h-9 w-20"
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
      {isCurrent && displayStock !== null && displayStock <= 0 && (
        <Badge variant="destructive" className="w-fit">
          نفدت الكمية
        </Badge>
      )}
      <span className="text-[11px] text-muted-foreground">
        {isCurrent ? `مخزون ${todayDate}` : "لم يُحدد مخزون لهذا اليوم"}
      </span>
      {error && (
        <span role="alert" className="text-[11px] text-destructive">
          {error}
        </span>
      )}
    </div>
  );
}
