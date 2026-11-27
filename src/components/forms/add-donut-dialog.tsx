/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useState } from "react";
import { createDonut } from "@/app/dashboard/products/actions";
import { useToast } from "@/components/ui/toast";
import type { Donut } from "@/components/tables/products/products-table";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DONUT_CATEGORIES,
  isDonutCategory,
  type DonutCategory,
} from "@/lib/donut-categories";
import { CheckCircle2, Loader2, Plus, Trash2 } from "lucide-react";

type DonutForm = {
  name: string;
  price: string;
  todayStock: string;
  image: File | null;
  is_available: boolean;
  category: DonutCategory | "";
};

const initialForm: DonutForm = {
  name: "",
  price: "",
  todayStock: "",
  image: null as File | null,
  is_available: true,
  category: "",
};

export default function AddDonutDialog({
  onCreated,
}: {
  onCreated: (product: Donut) => void;
}) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!form.image) {
      setPreview(null);
      return;
    }

    const imageUrl = URL.createObjectURL(form.image);
    setPreview(imageUrl);

    return () => URL.revokeObjectURL(imageUrl);
  }, [form.image]);

  useEffect(() => {
    if (!success) return;

    const timeoutId = window.setTimeout(() => {
      setOpen(false);
      setForm(initialForm);
      setError("");
      setSuccess(false);
    }, 1200);

    return () => window.clearTimeout(timeoutId);
  }, [success]);

  function updateForm<K extends keyof typeof initialForm>(
    key: K,
    value: (typeof initialForm)[K],
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function resetForm() {
    setForm(initialForm);
    setError("");
    setSuccess(false);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    const price = Number(form.price);

    if (!form.name.trim()) {
      setError("من فضلك أدخل اسم الدونات");
      return;
    }

    if (
      !form.price ||
      !/^\d{1,8}(?:\.\d{1,2})?$/.test(form.price.trim()) ||
      price <= 0
    ) {
      setError("السعر يجب أن يكون رقمًا أكبر من صفر بحد أقصى منزلتين عشريتين.");
      return;
    }

    if (
      form.todayStock.trim() !== "" &&
      (!/^\d{1,6}(?:\.\d{1,2})?$/.test(form.todayStock.trim()) ||
        Number(form.todayStock) > 100000)
    ) {
      setError("كمية اليوم يجب أن تكون رقمًا غير سالب وبحد أقصى 100000.");
      return;
    }

    if (!isDonutCategory(form.category)) {
      setError("من فضلك اختر نوع الدونات");
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.set("name", form.name.trim());
      formData.set("price", String(price));
      formData.set("today_stock", form.todayStock.trim());
      formData.set("is_available", String(form.is_available));
      formData.set("category", form.category);
      if (form.image) {
        formData.set("image", form.image);
      }

      const result = await createDonut(formData);
      if ("error" in result) {
        setError(result.error);
        toast(result.error, "error");
        return;
      }

      onCreated(result.product);
      setSuccess(true);
      toast("تمت إضافة الدونات بنجاح.");
    } catch {
      const message = "حدث خطأ أثناء إضافة الدونات";
      setError(message);
      toast(message, "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (loading || success) return;
        setOpen(value);
        if (!value) resetForm();
      }}
    >
      <DialogTrigger asChild className="fixed left-10 bottom-10 ">
        <Button>
          <Plus className="ml-2 h-4 w-4" />
          إضافة دونات جديدة
        </Button>
      </DialogTrigger>

      <DialogContent
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-[400px]"
        dir="rtl"
      >
        <DialogHeader>
          <DialogTitle>إضافة دونات جديدة</DialogTitle>
          <DialogDescription>
            أدخل بيانات الدونات لإضافتها إلى المتجر.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div
            role="status"
            className="flex min-h-64 flex-col items-center justify-center gap-3"
          >
            <Loader2
              className="size-9 animate-spin text-primary"
              aria-hidden="true"
            />
            <p className="text-sm text-muted-foreground">
              جارٍ إضافة الدونات...
            </p>
          </div>
        ) : success ? (
          <div
            role="status"
            className="flex min-h-64 flex-col items-center justify-center gap-3"
          >
            <CheckCircle2 className="size-10 text-primary" aria-hidden="true" />
            <p className="text-center text-sm font-medium">
              تمت إضافة الدونات بنجاح
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="donut-name">اسم الدونات</Label>
              <Input
                id="donut-name"
                value={form.name}
                onChange={(e) => updateForm("name", e.target.value)}
                placeholder="مثال: شوكولاتة"
                required
              />
            </div>

            <div>
              <div className="space-y-2">
                <Label htmlFor="donut-price">السعر (جنيه)</Label>
                <Input
                  id="donut-price"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.price}
                  onChange={(e) => updateForm("price", e.target.value)}
                  placeholder="50"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="donut-stock">مخزون اليوم (اختياري)</Label>
              <Input
                id="donut-stock"
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={form.todayStock}
                onChange={(e) => updateForm("todayStock", e.target.value)}
                placeholder="اتركه فارغًا إذا لم يُحدد"
              />
              <p className="text-xs text-muted-foreground">
                الصفر مسموح. يمكنك تعديل الكمية لاحقًا من جدول المنتجات.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="donut-category">نوع الدونات</Label>
              <Select
                value={form.category}
                onValueChange={(value) => {
                  if (isDonutCategory(value)) updateForm("category", value);
                }}
              >
                <SelectTrigger id="donut-category" className="w-full">
                  <SelectValue placeholder="اختر النوع" />
                </SelectTrigger>
                <SelectContent>
                  {DONUT_CATEGORIES.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="donut-image">صورة الدونات</Label>

              {!preview && (
                <Input
                  id="donut-image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) =>
                    updateForm("image", e.target.files?.[0] ?? null)
                  }
                />
              )}

              <p className="text-xs text-muted-foreground">
                JPG أو PNG أو WebP - بحد أقصى 5MB
              </p>

              {preview && (
                <div className="relative mt-3 w-full ">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={preview}
                    alt="معاينة صورة الدونات"
                    className=" rounded-lg border object-cover"
                  />

                  <button
                    type="button"
                    onClick={() => updateForm("image", null)}
                    className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-destructive text-white"
                    aria-label="حذف الصورة"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between rounded-lg border p-4">
              <div className="space-y-1">
                <Label htmlFor="donut-available">متاح للطلب</Label>
                <p className="text-sm text-muted-foreground">
                  تحديد إمكانية طلب الدونات من المتجر
                </p>
              </div>

              <Switch
                id="donut-available"
                checked={form.is_available}
                onCheckedChange={(value) => updateForm("is_available", value)}
              />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={loading}
              >
                إلغاء
              </Button>

              <Button type="submit" disabled={loading}>
                {loading ? "جاري الإضافة..." : "إضافة الدونات"}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
