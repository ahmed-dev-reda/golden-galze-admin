/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createDonut } from "@/app/dashboard/products/actions";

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
import { Plus } from "lucide-react";

const initialForm = {
  name: "",
  price: "",
  image: null as File | null,
  is_available: true,
};

export default function AddDonutDialog() {
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(false);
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
  function updateForm<K extends keyof typeof initialForm>(
    key: K,
    value: (typeof initialForm)[K],
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function resetForm() {
    setForm(initialForm);
    setError("");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    const price = Number(form.price);

    if (!form.name.trim()) {
      setError("من فضلك أدخل اسم الدونات");
      return;
    }

    if (!form.price || !Number.isInteger(price) || price <= 0) {
      setError("السعر يجب أن يكون رقمًا صحيحًا أكبر من صفر");
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.set("name", form.name.trim());
      formData.set("price", String(price));

      formData.set("is_available", String(form.is_available));
      if (form.image) {
        formData.set("image", form.image);
      }

      const result = await createDonut(formData);
      if (result.error) {
        setError(result.error);
        return;
      }

      resetForm();
      setOpen(false);
      router.refresh();
    } catch {
      setError("حدث خطأ أثناء إضافة الدونات");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        if (!value && !loading) resetForm();
      }}
    >
      <DialogTrigger asChild className="fixed left-10 bottom-10">
        <Button>
          <Plus className="ml-2 h-4 w-4" />
          إضافة دونات جديدة
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-[350px]" dir="rtl">
        <DialogHeader>
          <DialogTitle>إضافة دونات جديدة</DialogTitle>
          <DialogDescription>
            أدخل بيانات الدونات لإضافتها إلى المتجر.
          </DialogDescription>
        </DialogHeader>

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
                min="1"
                step="1"
                value={form.price}
                onChange={(e) => updateForm("price", e.target.value)}
                placeholder="50"
                required
              />
            </div>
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
                  ×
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
      </DialogContent>
    </Dialog>
  );
}
