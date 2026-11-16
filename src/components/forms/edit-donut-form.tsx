"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, X } from "lucide-react";

import { updateDonut } from "@/app/dashboard/products/actions";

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
} from "@/lib/donut-categories";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import Link from "next/link";
import type { Donut } from "@/components/tables/products/products-table";

type Props = {
  donut: Donut;
  mode?: "modal" | "page";
  onClose?: () => void;
  onUpdated?: (product: Donut) => void;
};

export default function EditDonutForm({
  donut,
  mode = "page",
  onClose,
  onUpdated,
}: Props) {
  const router = useRouter();

  const [open, setOpen] = useState(mode === "modal");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: donut.name ?? "",

    price: String(donut.price ?? ""),

    image: null as File | null,
    image_url: donut.image_url,
    is_available: donut.is_available,
    category: isDonutCategory(donut.category) ? donut.category : "",
  });

  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!form.image) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPreview(null);
      return;
    }

    const url = URL.createObjectURL(form.image);
    setPreview(url);

    return () => URL.revokeObjectURL(url);
  }, [form.image]);

  function updateForm<K extends keyof typeof form>(
    key: K,
    value: (typeof form)[K],
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function resetForm() {
    setForm({
      name: donut.name ?? "",
      price: String(donut.price ?? ""),

      image: null,
      image_url: donut.image_url,
      is_available: donut.is_available,
      category: isDonutCategory(donut.category) ? donut.category : "",
    });

    setError("");
  }

  function handleClose() {
    if (loading) return;

    setOpen(false);
    resetForm();

    if (mode === "modal") {
      onClose?.();
    }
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

    if (!isDonutCategory(form.category)) {
      setError("من فضلك اختر نوع الدونات");
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.set("id", donut.id);
      formData.set("name", form.name.trim());
      formData.set("price", String(price));
      formData.set("is_available", String(form.is_available));
      formData.set("category", form.category);
      formData.set("remove_image", String(form.image_url === null));
      if (form.image) {
        formData.set("image", form.image);
      }

      const result = await updateDonut(formData);
      if ("error" in result) {
        setError(result.error);
        return;
      }

      if (mode === "modal") {
        onUpdated?.(result.product);
        onClose?.();
      } else {
        router.push("/dashboard/products");
      }
    } catch {
      setError("حدث خطأ أثناء تعديل الدونات");
    } finally {
      setLoading(false);
    }
  }

  const imagePreview = preview ?? form.image_url;

  const formContent = (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label>اسم الدونات</Label>
        <Input
          value={form.name}
          onChange={(e) => updateForm("name", e.target.value)}
          placeholder="مثال: Chocolate Donut"
          required
        />
      </div>



    
        <div className="space-y-2">
          <Label>السعر</Label>
          <Input
            type="number"
            min="1"
            step="1"
            value={form.price}
            onChange={(e) => updateForm("price", e.target.value)}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="edit-donut-category">نوع الدونات</Label>
          <Select
            value={form.category}
            onValueChange={(value) => {
              if (isDonutCategory(value)) updateForm("category", value);
            }}
          >
            <SelectTrigger id="edit-donut-category" className="w-full">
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
        <Label>صورة الدونات</Label>

        {imagePreview && (
          <div className="relative w-full">
            <img
              src={imagePreview}
              alt={form.name}
              className="w-full rounded-lg object-cover"
            />

            <Button
              type="button"
              variant="destructive"
              size="icon"
              className="absolute -right-2 -top-2 h-7 w-7"
              onClick={() => {
                updateForm("image", null);
                updateForm("image_url", null);
              }}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        )}

        <Input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => updateForm("image", e.target.files?.[0] ?? null)}
        />
      </div>

      <div className="flex items-center justify-between">
        <Label>متاح للبيع</Label>
        <Switch
          checked={form.is_available}
          onCheckedChange={(checked) => updateForm("is_available", checked)}
        />
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? "جاري الحفظ..." : "حفظ التغييرات"}
      </Button>
    </form>
  );

  if (mode === "page") {
    return (
      <div className="mx-auto w-full max-w-2xl space-y-6">
        <div>
          <h1 className="text-xl flex items-center gap-4 font-bold transform translate-x-10">
            <Link href={"/dashboard/products"}>
              <ArrowRight />
            </Link>
            تعديل الدونات
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            قم بتعديل بيانات المنتج ثم احفظ التغييرات
          </p>
        </div>

        {formContent}
      </div>
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!value && !loading) handleClose();
      }}
    >
      <DialogContent
        dir="rtl"
        className="max-h-[90vh] overflow-y-auto sm:max-w-[500px]"
        showCloseButton={!loading}
        onEscapeKeyDown={(event) => {
          if (loading) event.preventDefault();
        }}
        onInteractOutside={(event) => {
          if (loading) event.preventDefault();
        }}
        onCloseAutoFocus={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>تعديل الدونات</DialogTitle>
          <DialogDescription>
            قم بتعديل بيانات المنتج ثم اضغط حفظ التغييرات
          </DialogDescription>
        </DialogHeader>

        {formContent}
      </DialogContent>
    </Dialog>
  );
}
