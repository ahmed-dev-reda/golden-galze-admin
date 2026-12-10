"use client";

import { useEffect, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { ArrowRight, Trash2 } from "lucide-react";

import { updateDonut } from "@/app/dashboard/products/actions";
import { useToast } from "@/components/ui/toast";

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
import { DONUT_CATEGORIES, isDonutCategory } from "@/lib/donut-categories";
import {
  editProductFormSchema,
  type EditProductFormValues,
} from "@/lib/validations/product";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import Link from "next/link";
import type { Donut } from "@/components/tables/products/products-table";

import { FieldError } from "./field-error";

type Props = {
  donut: Donut;
  mode?: "modal" | "page";
  onClose?: () => void;
  onUpdated?: (product: Donut) => void;
};

function toFormValues(donut: Donut): EditProductFormValues {
  return {
    name: donut.name ?? "",
    price: String(donut.price ?? ""),
    todayStock:
      donut.today_stock === null || donut.today_stock === undefined
        ? ""
        : String(donut.today_stock),
    image: null,
    imageUrl: donut.image_url ?? null,
    isAvailable: donut.is_available,
    category: isDonutCategory(donut.category) ? donut.category : "",
  };
}

export default function EditDonutForm({
  donut,
  mode = "page",
  onClose,
  onUpdated,
}: Props) {
  const router = useRouter();
  const { toast } = useToast();

  const [open, setOpen] = useState(mode === "modal");
  const [preview, setPreview] = useState<string | null>(null);

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<EditProductFormValues>({
    resolver: zodResolver(editProductFormSchema),
    defaultValues: toFormValues(donut),
  });

  const imageUrl = useWatch({ control, name: "imageUrl" });
  const name = useWatch({ control, name: "name" });

  // Revoke the object URL only after React has swapped to the new preview.
  useEffect(() => {
    if (!preview) return;
    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  function selectImage(file: File | null) {
    setValue("image", file, { shouldValidate: true, shouldDirty: true });
    setPreview(file ? URL.createObjectURL(file) : null);
  }

  function handleClose() {
    if (isSubmitting) return;

    setOpen(false);
    reset(toFormValues(donut));
    setPreview(null);

    if (mode === "modal") {
      onClose?.();
    }
  }

  async function onSubmit(values: EditProductFormValues) {
    const formData = new FormData();
    formData.set("id", donut.id);
    formData.set("name", values.name);
    formData.set("price", values.price);
    formData.set("today_stock", values.todayStock);
    formData.set("is_available", String(values.isAvailable));
    formData.set("category", values.category);
    formData.set("remove_image", String(values.imageUrl === null));
    if (values.image) {
      formData.set("image", values.image);
    }

    try {
      const result = await updateDonut(formData);
      if ("error" in result) {
        toast(result.error, "error");
        return;
      }

      toast("تم حفظ بيانات الدونات بنجاح.");
      if (mode === "modal") {
        onUpdated?.(result.product);
        onClose?.();
      } else {
        router.push("/dashboard/products");
      }
    } catch {
      toast("حدث خطأ أثناء تعديل الدونات", "error");
    }
  }

  const imagePreview = preview ?? imageUrl;

  const formContent = (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="space-y-2">
        <Label htmlFor="edit-donut-name">اسم الدونات</Label>
        <Input
          id="edit-donut-name"
          placeholder="مثال: Chocolate Donut"
          aria-invalid={Boolean(errors.name)}
          {...register("name")}
        />
        <FieldError message={errors.name?.message} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="edit-donut-price">السعر</Label>
        <Input
          id="edit-donut-price"
          type="number"
          min="0.01"
          step="0.01"
          aria-invalid={Boolean(errors.price)}
          {...register("price")}
        />
        <FieldError message={errors.price?.message} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="edit-donut-stock">مخزون اليوم</Label>
        <Input
          id="edit-donut-stock"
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
          الصفر مسموح. القيمة الفارغة تعني أنه لم يُحدد مخزون لهذا اليوم.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="edit-donut-category">نوع الدونات</Label>
        <Controller
          control={control}
          name="category"
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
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
          )}
        />
        <FieldError message={errors.category?.message} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="edit-donut-image">صورة الدونات</Label>

        {imagePreview && (
          <div className="relative w-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imagePreview}
              alt={name}
              className="w-full rounded-lg object-cover"
            />

            <Button
              type="button"
              variant="destructive"
              size="icon"
              className="absolute -right-2 -top-2 h-7 w-7"
              onClick={() => {
                setValue("image", null, { shouldDirty: true });
                setValue("imageUrl", null, { shouldDirty: true });
                setPreview(null);
              }}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        )}

        <Input
          id="edit-donut-image"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(event) =>
            selectImage(event.target.files?.[0] ?? null)
          }
        />
        <FieldError message={errors.image?.message} />
      </div>

      <div className="flex items-center justify-between">
        <Label htmlFor="edit-donut-available">متاح للبيع</Label>
        <Controller
          control={control}
          name="isAvailable"
          render={({ field }) => (
            <Switch
              id="edit-donut-available"
              checked={field.value}
              onCheckedChange={field.onChange}
            />
          )}
        />
      </div>

      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? "جاري الحفظ..." : "حفظ التغييرات"}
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
        if (!value && !isSubmitting) handleClose();
      }}
    >
      <DialogContent
        dir="rtl"
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-[400px]"
        showCloseButton={!isSubmitting}
        onEscapeKeyDown={(event) => {
          if (isSubmitting) event.preventDefault();
        }}
        onInteractOutside={(event) => {
          if (isSubmitting) event.preventDefault();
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
