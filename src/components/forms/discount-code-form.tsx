"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Banknote, BadgePercent, Loader2, Truck } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";

import { createDiscountCode } from "@/app/dashboard/discounts/actions";
import { FieldError } from "@/components/forms/field-error";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toast";
import {
  DISCOUNT_TYPE_DESCRIPTIONS,
  DISCOUNT_TYPE_LABELS,
  DISCOUNT_TYPES,
  type DiscountType,
} from "@/lib/discount-codes";
import { cn } from "@/lib/utils";
import {
  discountCodeFormSchema,
  type DiscountCodeFormValues,
} from "@/lib/validations/discount-code";

const TYPE_ICONS: Record<DiscountType, typeof Banknote> = {
  fixed: Banknote,
  percentage: BadgePercent,
  free_shipping: Truck,
};

const initialValues: DiscountCodeFormValues = {
  code: "",
  type: "fixed",
  value: "",
  minCartValue: "",
  maxDiscount: "",
};

export default function DiscountCodeForm() {
  const router = useRouter();
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<DiscountCodeFormValues>({
    resolver: zodResolver(discountCodeFormSchema),
    defaultValues: initialValues,
  });

  const discountType =
    useWatch({ control, name: "type" }) ?? initialValues.type;
  const isFreeShipping = discountType === "free_shipping";

  async function onSubmit(values: DiscountCodeFormValues) {
    try {
      const result = await createDiscountCode(values);
      if ("error" in result) {
        toast(result.error, "error");
        return;
      }

      toast(`تمت إضافة كود الخصم «${result.code.code}».`);
      reset(initialValues);
      router.refresh();
    } catch {
      toast("تعذر حفظ كود الخصم، يرجى المحاولة مرة أخرى.", "error");
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>إضافة كود خصم</CardTitle>
        <CardDescription>
          اكتب الكود الأول، وبعدها اختار هو يعمل إيه في السلة.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-5"
          noValidate
        >
          <div className="space-y-2">
            <Label htmlFor="discount-code">الكود</Label>
            <Input
              id="discount-code"
              dir="ltr"
              className="text-left uppercase"
              maxLength={40}
              placeholder="مثال: WELCOME10"
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.code)}
              {...register("code")}
            />
            <FieldError message={errors.code?.message} />
            <p className="text-xs text-muted-foreground">
              حروف إنجليزي وأرقام و - و _ فقط. الكود بيتخزن بحروف كبيرة.
            </p>
          </div>

          <fieldset className="space-y-3">
            <legend className="text-sm font-medium">الكود يعمل إيه؟</legend>
            <div
              role="radiogroup"
              aria-label="نوع كود الخصم"
              className="grid gap-3 sm:grid-cols-3"
            >
              {DISCOUNT_TYPES.map((type) => {
                const Icon = TYPE_ICONS[type];
                const selected = discountType === type;

                return (
                  <label
                    key={type}
                    className={cn(
                      "flex cursor-pointer flex-col gap-1 rounded-xl border p-3 transition-colors",
                      selected
                        ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                        : "border-input hover:bg-muted/50",
                    )}
                  >
                    <input
                      type="radio"
                      value={type}
                      className="sr-only"
                      disabled={isSubmitting}
                      {...register("type")}
                    />
                    <span className="flex items-center gap-2 text-sm font-medium">
                      <Icon
                        className="size-4 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      {DISCOUNT_TYPE_LABELS[type]}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {DISCOUNT_TYPE_DESCRIPTIONS[type]}
                    </span>
                  </label>
                );
              })}
            </div>
            <FieldError message={errors.type?.message} />
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-3">
            {!isFreeShipping && (
              <div className="space-y-2">
                <Label htmlFor="discount-value">
                  {discountType === "fixed"
                    ? "قيمة الخصم (جنيه)"
                    : "قيمة النسبة (%)"}
                </Label>
                <Input
                  id="discount-value"
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  max={discountType === "percentage" ? 100 : undefined}
                  step="0.01"
                  placeholder={discountType === "fixed" ? "50" : "10"}
                  disabled={isSubmitting}
                  aria-invalid={Boolean(errors.value)}
                  {...register("value")}
                />
                <FieldError message={errors.value?.message} />
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="discount-min-cart">
                الحد الأدنى لقيمة السلة (جنيه)
              </Label>
              <Input
                id="discount-min-cart"
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                placeholder="بدون حد أدنى"
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.minCartValue)}
                {...register("minCartValue")}
              />
              <FieldError message={errors.minCartValue?.message} />
            </div>

            {discountType === "fixed" && (
              <div className="space-y-2">
                <Label htmlFor="discount-max-discount">
                  الحد الأقصى للخصم (جنيه)
                </Label>
                <Input
                  id="discount-max-discount"
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  step="0.01"
                  placeholder="بدون حد أقصى"
                  disabled={isSubmitting}
                  aria-invalid={Boolean(errors.maxDiscount)}
                  {...register("maxDiscount")}
                />
                <FieldError message={errors.maxDiscount?.message} />
              </div>
            )}
          </div>

          <p className="text-xs text-muted-foreground">
            الحد الأدنى والحد الأقصى اختياريين — سيبهم فاضيين لو مش عاوزهم.
          </p>

          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                جارٍ الإضافة...
              </>
            ) : (
              "إضافة الكود"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
