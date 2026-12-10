"use client";

import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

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
import { DONUT_CATEGORIES } from "@/lib/donut-categories";
import {
  productFormSchema,
  type ProductFormValues,
} from "@/lib/validations/product";
import { CheckCircle2, Loader2, Plus, Trash2 } from "lucide-react";

import { FieldError } from "./field-error";

const initialValues: ProductFormValues = {
  name: "",
  price: "",
  todayStock: "",
  image: null,
  isAvailable: true,
  category: "",
};

export default function AddDonutDialog({
  onCreated,
}: {
  onCreated: (product: Donut) => void;
}) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [success, setSuccess] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: initialValues,
  });

  // Revoke the object URL only after React has swapped to the new preview.
  useEffect(() => {
    if (!preview) return;
    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  function selectImage(file: File | null) {
    setValue("image", file, { shouldValidate: true, shouldDirty: true });
    setPreview(file ? URL.createObjectURL(file) : null);
  }

  useEffect(() => {
    if (!success) return;

    const timeoutId = window.setTimeout(() => {
      setOpen(false);
      reset(initialValues);
      setSuccess(false);
      setPreview(null);
    }, 1200);

    return () => window.clearTimeout(timeoutId);
  }, [success, reset]);

  async function onSubmit(values: ProductFormValues) {
    const formData = new FormData();
    formData.set("name", values.name);
    formData.set("price", values.price);
    formData.set("today_stock", values.todayStock);
    formData.set("is_available", String(values.isAvailable));
    formData.set("category", values.category);
    if (values.image) {
      formData.set("image", values.image);
    }

    try {
      const result = await createDonut(formData);
      if ("error" in result) {
        toast(result.error, "error");
        return;
      }

      onCreated(result.product);
      setSuccess(true);
      toast("تمت إضافة الدونات بنجاح.");
    } catch {
      toast("حدث خطأ أثناء إضافة الدونات", "error");
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (isSubmitting || success) return;
        setOpen(value);
        if (!value) {
          reset(initialValues);
          setSuccess(false);
          setPreview(null);
        }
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

        {isSubmitting ? (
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
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-5"
            noValidate
          >
            <div className="space-y-2">
              <Label htmlFor="donut-name">اسم الدونات</Label>
              <Input
                id="donut-name"
                placeholder="مثال: شوكولاتة"
                aria-invalid={Boolean(errors.name)}
                {...register("name")}
              />
              <FieldError message={errors.name?.message} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="donut-price">السعر (جنيه)</Label>
              <Input
                id="donut-price"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="50"
                aria-invalid={Boolean(errors.price)}
                {...register("price")}
              />
              <FieldError message={errors.price?.message} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="donut-stock">مخزون اليوم (اختياري)</Label>
              <Input
                id="donut-stock"
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                placeholder="اتركه فارغًا إذا لم يُحدد"
                aria-invalid={Boolean(errors.todayStock)}
                {...register("todayStock")}
              />
              <FieldError message={errors.todayStock?.message} />
              <p className="text-xs text-muted-foreground">
                الصفر مسموح. يمكنك تعديل الكمية لاحقًا من جدول المنتجات.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="donut-category">نوع الدونات</Label>
              <Controller
                control={control}
                name="category"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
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
                )}
              />
              <FieldError message={errors.category?.message} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="donut-image">صورة الدونات</Label>

              {!preview && (
                <Input
                  id="donut-image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) =>
                    selectImage(event.target.files?.[0] ?? null)
                  }
                />
              )}
              <FieldError message={errors.image?.message} />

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
                    onClick={() => selectImage(null)}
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

              <Controller
                control={control}
                name="isAvailable"
                render={({ field }) => (
                  <Switch
                    id="donut-available"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={isSubmitting}
              >
                إلغاء
              </Button>

              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "جاري الإضافة..." : "إضافة الدونات"}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
