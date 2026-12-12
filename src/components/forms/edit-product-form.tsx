"use client";

import { useEffect, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { ArrowRight, Trash2 } from "lucide-react";

import { updateProduct } from "@/app/dashboard/products/actions";
import { useToast } from "@/components/ui/toast";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { buildCategoryOptions } from "@/lib/product-categories";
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
import { ProductCategoryField } from "./product-category-field";

type Props = {
  donut: Donut;
  /** Categories already used by the products list. */
  categories?: string[];
  mode?: "modal" | "page";
  onClose?: () => void;
  onUpdated?: (product: Donut) => void;
};

function toFormValues(donut: Donut): EditProductFormValues {
  return {
    name: donut.name ?? "",
    description: donut.description ?? "",
    price: String(donut.price ?? ""),
    discountPrice:
      donut.discount_price === null ||
      donut.discount_price === undefined ||
      Number.isNaN(Number(donut.discount_price))
        ? ""
        : String(donut.discount_price),
    todayStock:
      donut.today_stock === null || donut.today_stock === undefined
        ? ""
        : String(donut.today_stock),
    image: null,
    imageUrl: donut.image_url ?? null,
    isAvailable: donut.is_available,
    category: donut.category ?? "",
  };
}

export default function EditProductForm({
  donut,
  categories = [],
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
    formData.set("description", values.description);
    formData.set("price", values.price);
    formData.set("discount_price", values.discountPrice);
    formData.set("today_stock", values.todayStock);
    formData.set("is_available", String(values.isAvailable));
    formData.set("category", values.category);
    formData.set("remove_image", String(values.imageUrl === null));
    if (values.image) {
      formData.set("image", values.image);
    }

    try {
      const result = await updateProduct(formData);
      if ("error" in result) {
        toast(result.error, "error");
        return;
      }

      toast("تم حفظ بيانات المنتج بنجاح.");
      if (result.warning) toast(result.warning, "error");
      if (mode === "modal") {
        onUpdated?.(result.product);
        onClose?.();
      } else {
        router.push("/dashboard/products");
      }
    } catch {
      toast("حدث خطأ أثناء تعديل المنتج", "error");
    }
  }

  const imagePreview = preview ?? imageUrl;

  const formContent = (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="space-y-2">
        <Label htmlFor="edit-product-name">اسم المنتج</Label>
        <Input
          id="edit-product-name"
          placeholder="مثال: شوكولاتة"
          aria-invalid={Boolean(errors.name)}
          {...register("name")}
        />
        <FieldError message={errors.name?.message} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="edit-product-description">الوصف</Label>
        <Textarea
          id="edit-product-description"
          rows={3}
          maxLength={2000}
          placeholder="وصف قصير للمنتج يظهر في كارت المنتج..."
          aria-invalid={Boolean(errors.description)}
          {...register("description")}
        />
        <FieldError message={errors.description?.message} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="edit-product-price">السعر الفعلي (جنيه)</Label>
          <Input
            id="edit-product-price"
            type="number"
            min="0.01"
            step="0.01"
            aria-invalid={Boolean(errors.price)}
            {...register("price")}
          />
          <FieldError message={errors.price?.message} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="edit-product-discount-price">
            سعر الخصم (جنيه)
          </Label>
          <Input
            id="edit-product-discount-price"
            type="number"
            min="0.01"
            step="0.01"
            placeholder="اختياري"
            aria-invalid={Boolean(errors.discountPrice)}
            {...register("discountPrice")}
          />
          <FieldError message={errors.discountPrice?.message} />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="edit-product-stock">مخزون اليوم</Label>
        <Input
          id="edit-product-stock"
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

      <ProductCategoryField
        control={control}
        id="edit-product-category"
        options={buildCategoryOptions([
          ...categories,
          donut.category,
        ])}
        error={errors.category?.message}
      />

      <div className="space-y-2">
        <Label htmlFor="edit-product-image">صورة المنتج</Label>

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
          id="edit-product-image"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(event) =>
            selectImage(event.target.files?.[0] ?? null)
          }
        />
        <FieldError message={errors.image?.message} />
      </div>

      <div className="flex items-center justify-between">
        <Label htmlFor="edit-product-available">متاح للبيع</Label>
        <Controller
          control={control}
          name="isAvailable"
          render={({ field }) => (
            <Switch
              id="edit-product-available"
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
            تعديل المنتج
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
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-[420px]"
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
          <DialogTitle>تعديل المنتج</DialogTitle>
          <DialogDescription>
            قم بتعديل بيانات المنتج ثم اضغط حفظ التغييرات
          </DialogDescription>
        </DialogHeader>

        {formContent}
      </DialogContent>
    </Dialog>
  );
}
