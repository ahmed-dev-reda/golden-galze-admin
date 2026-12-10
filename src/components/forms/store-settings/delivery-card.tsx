"use client";

import { useState } from "react";
import { useFieldArray, useFormContext } from "react-hook-form";
import { Plus, Trash2 } from "lucide-react";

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
import {
  newDeliveryAreaNameSchema,
  type StoreSettingsFormValues,
} from "@/lib/validations/store-settings";

import { FieldError } from "../field-error";

/** Delivery areas, their prices, the waiver and the free-delivery threshold. */
export function DeliveryCard() {
  const {
    control,
    register,
    getValues,
    formState: { errors, isSubmitting },
  } = useFormContext<StoreSettingsFormValues>();
  const { fields, append, remove } = useFieldArray({
    control,
    name: "deliveryAreas",
  });

  // `newArea` is only the input buffer before the area is added to the form.
  const [newArea, setNewArea] = useState("");
  const [areaError, setAreaError] = useState("");

  function addArea() {
    const parsed = newDeliveryAreaNameSchema.safeParse(newArea);
    if (!parsed.success) {
      setAreaError(parsed.error.issues[0]?.message ?? "اسم المنطقة غير صحيح.");
      return;
    }

    const name = parsed.data;
    const existing = getValues("deliveryAreas");
    if (
      existing.some(
        (area) =>
          area.name.trim().toLocaleLowerCase() === name.toLocaleLowerCase(),
      )
    ) {
      setAreaError("هذه المنطقة موجودة بالفعل.");
      return;
    }
    if (existing.length >= 50) {
      setAreaError("لا يمكن إضافة أكثر من 50 منطقة.");
      return;
    }

    append({ name, fee: getValues("deliveryFee") || "0" });
    setNewArea("");
    setAreaError("");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>إعدادات التوصيل</CardTitle>
        <CardDescription>حدد سعر التوصيل لكل منطقة متاحة.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <label className="flex items-start gap-3 rounded-md border border-dashed p-3 text-sm">
          <input
            className="mt-0.5 size-4 accent-primary"
            type="checkbox"
            disabled={isSubmitting}
            {...register("deliveryFeeWaived")}
          />
          <span className="space-y-1">
            <span className="block font-medium">
              إلغاء رسوم التوصيل حاليًا (توصيل مجاني)
            </span>
          </span>
        </label>

        <div className="space-y-2">
          <Label htmlFor="free-delivery-threshold">
            توصيل مجاني لو المشتريات عدّت (جنيه)
          </Label>
          <Input
            id="free-delivery-threshold"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            placeholder="مثال: 300"
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.freeDeliveryThreshold)}
            {...register("freeDeliveryThreshold")}
          />
          <FieldError message={errors.freeDeliveryThreshold?.message} />
        </div>

        <div className="space-y-3">
          <div>
            <h3 className="text-sm font-medium">مناطق التوصيل وأسعارها</h3>
          </div>
          <div className="flex gap-2">
            <Input
              value={newArea}
              onChange={(event) => setNewArea(event.target.value)}
              placeholder="مثال: العصافرة"
              maxLength={100}
              disabled={isSubmitting}
              aria-label="اسم منطقة التوصيل"
              aria-invalid={Boolean(areaError)}
            />
            <Button
              type="button"
              variant="outline"
              onClick={addArea}
              disabled={isSubmitting}
            >
              <Plus aria-hidden="true" />
              إضافة
            </Button>
          </div>
          <FieldError message={areaError} />
          <FieldError message={errors.deliveryAreas?.root?.message} />

          {fields.length > 0 ? (
            <ul className="space-y-2">
              {fields.map((field, index) => (
                <li key={field.id} className="flex items-center gap-2">
                  <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Input
                        maxLength={100}
                        disabled={isSubmitting}
                        aria-label={`منطقة التوصيل ${index + 1}`}
                        aria-invalid={Boolean(
                          errors.deliveryAreas?.[index]?.name,
                        )}
                        {...register(`deliveryAreas.${index}.name`)}
                      />
                      <FieldError
                        message={errors.deliveryAreas?.[index]?.name?.message}
                      />
                    </div>
                    <div className="space-y-1">
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        disabled={isSubmitting}
                        aria-label={`سعر توصيل ${field.name}`}
                        aria-invalid={Boolean(
                          errors.deliveryAreas?.[index]?.fee,
                        )}
                        {...register(`deliveryAreas.${index}.fee`)}
                      />
                      <FieldError
                        message={errors.deliveryAreas?.[index]?.fee?.message}
                      />
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="icon"
                    variant="destructive"
                    onClick={() => remove(index)}
                    disabled={isSubmitting}
                    aria-label={`حذف ${field.name}`}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
              أضف منطقة توصيل واحدة على الأقل.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
