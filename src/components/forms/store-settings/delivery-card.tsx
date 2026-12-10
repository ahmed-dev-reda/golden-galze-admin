"use client";

import { useState } from "react";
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
import { useStoreSettingsForm } from "./store-settings-context";

/** Delivery areas, their prices, the waiver and the free-delivery threshold. */
export function DeliveryCard() {
  const { draft, saving, update, setError } = useStoreSettingsForm();
  const [newArea, setNewArea] = useState("");

  function addArea() {
    const area = newArea.trim();
    if (!area) {
      setError("اكتب اسم المنطقة أولًا.");
      return;
    }
    if (area.length > 100) {
      setError("اسم المنطقة يجب ألا يزيد عن 100 حرف.");
      return;
    }
    if (
      draft.deliveryAreas.some(
        (existingArea) =>
          existingArea.toLocaleLowerCase() === area.toLocaleLowerCase(),
      )
    ) {
      setError("هذه المنطقة موجودة بالفعل.");
      return;
    }
    if (draft.deliveryAreas.length >= 50) {
      setError("لا يمكن إضافة أكثر من 50 منطقة.");
      return;
    }

    update("deliveryAreas", [...draft.deliveryAreas, area]);
    update("deliveryFees", {
      ...draft.deliveryFees,
      [area]: Number(draft.deliveryFee),
    });
    setNewArea("");
    setError("");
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
            name="delivery_fee_waived"
            type="checkbox"
            checked={draft.deliveryFeeWaived}
            onChange={(event) =>
              update("deliveryFeeWaived", event.target.checked)
            }
            disabled={saving}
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
            name="free_delivery_threshold"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            placeholder="مثال: 300"
            value={draft.freeDeliveryThreshold}
            onChange={(event) =>
              update("freeDeliveryThreshold", event.target.value)
            }
            disabled={saving}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="delivery-fee">سعر التوصيل (جنيه)</Label>
          <Input
            id="delivery-fee"
            name="delivery_fee"
            type="number"
            min="0"
            step="1"
            value={draft.deliveryFee}
            onChange={(event) => update("deliveryFee", event.target.value)}
            required
            disabled={saving}
          />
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
              disabled={saving}
              aria-label="اسم منطقة التوصيل"
            />
            <Button
              type="button"
              variant="outline"
              onClick={addArea}
              disabled={saving}
            >
              <Plus aria-hidden="true" />
              إضافة
            </Button>
          </div>

          {draft.deliveryAreas.length > 0 ? (
            <>
              <ul className="space-y-2">
                {draft.deliveryAreas.map((area, index) => (
                  <li
                    key={`${index}-${area}`}
                    className="flex items-center gap-2"
                  >
                    <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
                      <Input
                        value={area}
                        onChange={(event) => {
                          const value = event.target.value;
                          update(
                            "deliveryAreas",
                            draft.deliveryAreas.map((item, itemIndex) =>
                              itemIndex === index ? value : item,
                            ),
                          );
                          update("deliveryFees", {
                            ...draft.deliveryFees,
                            [value]:
                              draft.deliveryFees[area] ??
                              Number(draft.deliveryFee),
                          });
                        }}
                        maxLength={100}
                        required
                        disabled={saving}
                        aria-label={`منطقة التوصيل ${index + 1}`}
                      />
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={draft.deliveryFees[area] ?? draft.deliveryFee}
                        onChange={(event) =>
                          update("deliveryFees", {
                            ...draft.deliveryFees,
                            [area]: Number(event.target.value),
                          })
                        }
                        required
                        disabled={saving}
                        aria-label={`سعر توصيل ${area}`}
                      />
                    </div>
                    <Button
                      type="button"
                      size="icon"
                      variant="destructive"
                      onClick={() =>
                        update(
                          "deliveryAreas",
                          draft.deliveryAreas.filter(
                            (_, itemIndex) => itemIndex !== index,
                          ),
                        )
                      }
                      disabled={saving}
                      aria-label={`حذف ${area}`}
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                    <input
                      type="hidden"
                      name="delivery_areas"
                      value={area}
                    />
                  </li>
                ))}
              </ul>
              <input
                type="hidden"
                name="delivery_fees"
                value={JSON.stringify(
                  Object.fromEntries(
                    draft.deliveryAreas.map((area) => [
                      area.trim(),
                      draft.deliveryFees[area] ?? Number(draft.deliveryFee),
                    ]),
                  ),
                )}
              />
            </>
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
