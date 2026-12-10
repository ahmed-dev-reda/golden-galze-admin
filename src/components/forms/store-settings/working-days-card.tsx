"use client";

import { useState } from "react";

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
import { useStoreSettingsForm } from "./store-settings-context";

/** Working days and the specific holiday dates. */
export function WorkingDaysCard() {
  const { draft, saving, update, setError } = useStoreSettingsForm();
  const [newHoliday, setNewHoliday] = useState("");

  function addHoliday() {
    const date = newHoliday.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setError("اختر تاريخ الإجازة أولًا.");
      return;
    }
    if (draft.holidays.includes(date)) {
      setError("هذا التاريخ مضاف بالفعل.");
      return;
    }
    if (draft.holidays.length >= 60) {
      setError("لا يمكن إضافة أكثر من 60 يوم إجازة.");
      return;
    }
    update("holidays", [...draft.holidays, date].sort());
    setNewHoliday("");
    setError("");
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
              const checked = draft.workingDays.includes(day);
              return (
                <label key={day} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="size-4 accent-primary"
                    checked={checked}
                    disabled={saving}
                    onChange={() =>
                      update(
                        "workingDays",
                        checked
                          ? draft.workingDays.filter((item) => item !== day)
                          : [...draft.workingDays, day],
                      )
                    }
                  />
                  {day}
                </label>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            اليوم اللي مش متحدد مش هيطهر في المتجر
          </p>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-medium">أيام الإجازة</h3>
          <div className="flex flex-wrap gap-2">
            {draft.holidays.map((date) => (
              <span
                key={date}
                dir="ltr"
                className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs"
              >
                {date}
                <button
                  type="button"
                  aria-label={`حذف إجازة ${date}`}
                  disabled={saving}
                  onClick={() =>
                    update(
                      "holidays",
                      draft.holidays.filter((item) => item !== date),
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
              disabled={saving}
              onChange={(event) => setNewHoliday(event.target.value)}
              aria-label="تاريخ إجازة جديد"
              className="max-w-48"
            />
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={addHoliday}
            >
              إضافة
            </Button>
          </div>
        </div>

        {draft.workingDays.map((day) => (
          <input key={day} type="hidden" name="working_days" value={day} />
        ))}
        {draft.holidays.map((date) => (
          <input key={date} type="hidden" name="holidays" value={date} />
        ))}
      </CardContent>
    </Card>
  );
}
