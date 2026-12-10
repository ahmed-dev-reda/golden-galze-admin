"use client";

import { useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { WORKING_DAY_OPTIONS } from "@/lib/store-settings";
import {
  newHolidaySchema,
  type StoreSettingsFormValues,
} from "@/lib/validations/store-settings";

import { FieldError } from "../field-error";

type WorkingDay = StoreSettingsFormValues["workingDays"][number];

/** Working days and the specific holiday dates. */
export function WorkingDaysCard() {
  const {
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useFormContext<StoreSettingsFormValues>();

  const workingDays = useWatch({ control, name: "workingDays" });
  const holidays = useWatch({ control, name: "holidays" });

  // `newHoliday` is only the input buffer before the date is added to the form.
  const [newHoliday, setNewHoliday] = useState("");
  const [holidayError, setHolidayError] = useState("");

  function toggleDay(day: WorkingDay, checked: boolean) {
    setValue(
      "workingDays",
      checked
        ? [...workingDays, day]
        : workingDays.filter((item) => item !== day),
      { shouldDirty: true, shouldValidate: true },
    );
  }

  function addHoliday() {
    const parsed = newHolidaySchema.safeParse(newHoliday);
    if (!parsed.success) {
      setHolidayError(parsed.error.issues[0]?.message ?? "تاريخ الإجازة غير صحيح.");
      return;
    }
    const date = parsed.data;
    if (holidays.includes(date)) {
      setHolidayError("هذا التاريخ مضاف بالفعل.");
      return;
    }
    if (holidays.length >= 60) {
      setHolidayError("لا يمكن إضافة أكثر من 60 يوم إجازة.");
      return;
    }

    setValue("holidays", [...holidays, date].sort(), {
      shouldDirty: true,
      shouldValidate: true,
    });
    setNewHoliday("");
    setHolidayError("");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>أيام العمل والإجازات</CardTitle>
        <CardDescription>
          الأيام دي هتظهر في المتجر، والإجازات هتوقف العمل في تواريخ محددة.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <h3 className="mb-2 text-sm font-medium">أيام العمل</h3>
          <div className="flex flex-wrap gap-3">
            {WORKING_DAY_OPTIONS.map((day) => {
              const checked = workingDays.includes(day);
              return (
                <label key={day} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="size-4 accent-primary"
                    checked={checked}
                    disabled={isSubmitting}
                    onChange={(event) =>
                      toggleDay(day, event.target.checked)
                    }
                  />
                  {day}
                </label>
              );
            })}
          </div>
          <FieldError message={errors.workingDays?.message} />
          <p className="mt-2 text-xs text-muted-foreground">
            اليوم اللي مش متحدد مش هيطهر في المتجر
          </p>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-medium">أيام الإجازة</h3>
          <div className="flex flex-wrap gap-2">
            {holidays.map((date) => (
              <span
                key={date}
                dir="ltr"
                className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs"
              >
                {date}
                <button
                  type="button"
                  aria-label={`حذف إجازة ${date}`}
                  disabled={isSubmitting}
                  onClick={() =>
                    setValue(
                      "holidays",
                      holidays.filter((item) => item !== date),
                      { shouldDirty: true, shouldValidate: true },
                    )
                  }
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <Input
              type="date"
              value={newHoliday}
              disabled={isSubmitting}
              onChange={(event) => setNewHoliday(event.target.value)}
              aria-label="تاريخ إجازة جديد"
              aria-invalid={Boolean(holidayError)}
              className="max-w-48"
            />
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={addHoliday}
            >
              إضافة
            </Button>
          </div>
          <FieldError message={holidayError} />
          <FieldError message={errors.holidays?.message} />
        </div>
      </CardContent>
    </Card>
  );
}
