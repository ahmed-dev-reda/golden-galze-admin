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
import { composeDeliveryAreaName } from "@/lib/delivery-areas";
import {
  newDeliveryAreaNameSchema,
  newDeliveryGovernorateNameSchema,
  type StoreSettingsFormValues,
} from "@/lib/validations/store-settings";

import { FieldError } from "../field-error";

const MAX_GOVERNORATES = 20;
const MAX_AREAS = 50;
const MAX_STORED_AREA_NAME = 100;

/** Governorates, the areas inside each one, and their delivery prices. */
export function DeliveryCard() {
  const {
    control,
    register,
    getValues,
    formState: { errors, isSubmitting },
  } = useFormContext<StoreSettingsFormValues>();
  const { fields, append, remove } = useFieldArray({
    control,
    name: "deliveryGovernorates",
  });

  const [newGovernorate, setNewGovernorate] = useState("");
  const [governorateError, setGovernorateError] = useState("");

  function addGovernorate() {
    const parsed = newDeliveryGovernorateNameSchema.safeParse(newGovernorate);
    if (!parsed.success) {
      setGovernorateError(
        parsed.error.issues[0]?.message ?? "اسم المحافظة غير صحيح.",
      );
      return;
    }

    const name = parsed.data;
    const existing = getValues("deliveryGovernorates");
    if (
      existing.some(
        (governorate) =>
          governorate.name.trim().toLocaleLowerCase() ===
          name.toLocaleLowerCase(),
      )
    ) {
      setGovernorateError("هذه المحافظة موجودة بالفعل.");
      return;
    }
    if (existing.length >= MAX_GOVERNORATES) {
      setGovernorateError(
        `لا يمكن إضافة أكثر من ${MAX_GOVERNORATES} محافظة.`,
      );
      return;
    }

    append({
      name,
      areas: [{ name: "", fee: getValues("deliveryFee") || "0" }],
    });
    setNewGovernorate("");
    setGovernorateError("");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>إعدادات التوصيل</CardTitle>
        <CardDescription>
          أضف المحافظات، ثم مناطق التوصيل وسعر كل منطقة داخل المحافظة.
        </CardDescription>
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

        <FreeDeliveryThresholdField />

        <div className="space-y-3">
          <div>
            <h3 className="text-sm font-medium">المحافظات ومناطق التوصيل</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              كل محافظة ليها مناطقها وأسعارها المستقلة.
            </p>
          </div>

          <div className="flex gap-2">
            <Input
              value={newGovernorate}
              onChange={(event) => setNewGovernorate(event.target.value)}
              placeholder="مثال: الإسكندرية"
              maxLength={50}
              disabled={isSubmitting}
              aria-label="اسم المحافظة"
              aria-invalid={Boolean(governorateError)}
            />
            <Button
              type="button"
              variant="outline"
              onClick={addGovernorate}
              disabled={isSubmitting}
            >
              <Plus aria-hidden="true" />
              إضافة محافظة
            </Button>
          </div>
          <FieldError message={governorateError} />
          <FieldError message={errors.deliveryGovernorates?.root?.message} />

          {fields.length > 0 ? (
            <div className="space-y-3">
              {fields.map((field, index) => (
                <GovernorateGroup
                  key={field.id}
                  index={index}
                  canRemove={fields.length > 1}
                  onRemove={() => remove(index)}
                  disabled={isSubmitting}
                />
              ))}
            </div>
          ) : (
            <p className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
              أضف محافظة توصيل واحدة على الأقل.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function FreeDeliveryThresholdField() {
  const {
    register,
    formState: { errors, isSubmitting },
  } = useFormContext<StoreSettingsFormValues>();

  return (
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
  );
}

function GovernorateGroup({
  index,
  canRemove,
  onRemove,
  disabled,
}: {
  index: number;
  canRemove: boolean;
  onRemove: () => void;
  disabled: boolean;
}) {
  const {
    control,
    register,
    getValues,
    formState: { errors, isSubmitting },
  } = useFormContext<StoreSettingsFormValues>();
  const { fields, append, remove } = useFieldArray({
    control,
    name: `deliveryGovernorates.${index}.areas`,
  });

  const [newArea, setNewArea] = useState("");
  const [areaError, setAreaError] = useState("");
  const governorateErrors = errors.deliveryGovernorates?.[index];
  const isDisabled = disabled || isSubmitting;

  function addArea() {
    const parsed = newDeliveryAreaNameSchema.safeParse(newArea);
    if (!parsed.success) {
      setAreaError(parsed.error.issues[0]?.message ?? "اسم المنطقة غير صحيح.");
      return;
    }

    const name = parsed.data;
    const governorateName = getValues(
      `deliveryGovernorates.${index}.name`,
    ).trim();
    const existing = getValues(`deliveryGovernorates.${index}.areas`) ?? [];
    if (
      existing.some(
        (area) =>
          area.name.trim().toLocaleLowerCase() === name.toLocaleLowerCase(),
      )
    ) {
      setAreaError("هذه المنطقة موجودة بالفعل داخل المحافظة.");
      return;
    }

    const totalAreas = getValues("deliveryGovernorates").reduce(
      (count, governorate) => count + governorate.areas.length,
      0,
    );
    if (totalAreas >= MAX_AREAS) {
      setAreaError(`لا يمكن إضافة أكثر من ${MAX_AREAS} منطقة إجمالًا.`);
      return;
    }

    if (
      composeDeliveryAreaName(governorateName, name).length >
      MAX_STORED_AREA_NAME
    ) {
      setAreaError("اسم المحافظة والمنطقة معًا يجب ألا يزيد عن 100 حرف.");
      return;
    }

    append({ name, fee: getValues("deliveryFee") || "0" });
    setNewArea("");
    setAreaError("");
  }

  return (
    <div className="space-y-3 rounded-lg border bg-muted/20 p-3">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1 space-y-1">
          <Label htmlFor={`governorate-name-${index}`}>المحافظة</Label>
          <Input
            id={`governorate-name-${index}`}
            maxLength={50}
            disabled={isDisabled}
            aria-invalid={Boolean(governorateErrors?.name)}
            {...register(`deliveryGovernorates.${index}.name`)}
          />
          <FieldError message={governorateErrors?.name?.message} />
        </div>
        <Button
          type="button"
          size="icon"
          variant="destructive"
          onClick={onRemove}
          disabled={isDisabled || !canRemove}
          aria-label="حذف المحافظة"
          title={
            canRemove
              ? "حذف المحافظة"
              : "لازم تفضل محافظة توصيل واحدة على الأقل."
          }
        >
          <Trash2 aria-hidden="true" />
        </Button>
      </div>

      <div className="space-y-2">
        <h4 className="text-xs font-semibold text-muted-foreground">
          المناطق وأسعار التوصيل
        </h4>

        {fields.map((field, areaIndex) => (
          <div key={field.id} className="flex items-start gap-2">
            <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[minmax(0,1fr)_120px]">
              <div className="space-y-1">
                <Input
                  maxLength={80}
                  placeholder="اسم المنطقة"
                  disabled={isDisabled}
                  aria-label={`منطقة التوصيل ${areaIndex + 1}`}
                  aria-invalid={Boolean(
                    governorateErrors?.areas?.[areaIndex]?.name,
                  )}
                  {...register(
                    `deliveryGovernorates.${index}.areas.${areaIndex}.name`,
                  )}
                />
                <FieldError
                  message={governorateErrors?.areas?.[areaIndex]?.name?.message}
                />
              </div>
              <div className="space-y-1">
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  placeholder="سعر التوصيل"
                  disabled={isDisabled}
                  aria-label={`سعر توصيل ${field.name || `منطقة ${areaIndex + 1}`}`}
                  aria-invalid={Boolean(
                    governorateErrors?.areas?.[areaIndex]?.fee,
                  )}
                  {...register(
                    `deliveryGovernorates.${index}.areas.${areaIndex}.fee`,
                  )}
                />
                <FieldError
                  message={governorateErrors?.areas?.[areaIndex]?.fee?.message}
                />
              </div>
            </div>
            <Button
              type="button"
              size="icon"
              variant="destructive"
              onClick={() => remove(areaIndex)}
              disabled={isDisabled || fields.length <= 1}
              aria-label={`حذف ${field.name || `منطقة ${areaIndex + 1}`}`}
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </div>
        ))}

        <div className="flex gap-2">
          <Input
            value={newArea}
            onChange={(event) => setNewArea(event.target.value)}
            placeholder="مثال: العصافرة"
            maxLength={80}
            disabled={isDisabled}
            aria-label="اسم منطقة جديدة"
            aria-invalid={Boolean(areaError)}
          />
          <Button
            type="button"
            variant="outline"
            onClick={addArea}
            disabled={isDisabled}
          >
            <Plus aria-hidden="true" />
            إضافة منطقة
          </Button>
        </div>
        <FieldError message={areaError} />
      </div>
    </div>
  );
}
