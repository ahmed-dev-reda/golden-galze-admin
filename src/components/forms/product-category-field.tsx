"use client";

import { useState } from "react";
import { Controller, type Control, type FieldValues, type Path } from "react-hook-form";
import { Plus, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { FieldError } from "./field-error";

type Props<T extends FieldValues & { category: string }> = {
  control: Control<T>;
  id: string;
  /** Categories already used by products, plus the suggestions. */
  options: string[];
  error?: string;
};

/**
 * The product category picker. Known categories are offered in a select, and
 * "صنف جديد" reveals an input so any new category can be added on the spot.
 */
export function ProductCategoryField<T extends FieldValues & { category: string }>({
  control,
  id,
  options,
  error,
}: Props<T>) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const [addedOptions, setAddedOptions] = useState<string[]>([]);

  const allOptions = Array.from(new Set([...options, ...addedOptions]));

  return (
    <Controller
      control={control}
      name={"category" as Path<T>}
      render={({ field }) => {
        function closeAdding() {
          setDraft("");
          setAdding(false);
        }

        function addCategory() {
          const category = draft.trim();
          if (!category) return;

          if (!allOptions.includes(category)) {
            setAddedOptions((current) => [...current, category]);
          }
          field.onChange(category);
          closeAdding();
        }

        return (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor={id}>الصنف</Label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={() => setAdding((current) => !current)}
              >
                <Plus className="size-3.5" />
                صنف جديد
              </Button>
            </div>

            <Select
              dir="rtl"
              value={field.value}
              onValueChange={field.onChange}
            >
              <SelectTrigger
                id={id}
                className="w-full"
                aria-invalid={Boolean(error)}
              >
                <SelectValue placeholder="اختر الصنف" />
              </SelectTrigger>
              <SelectContent>
                {allOptions.map((category) => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {adding && (
              <div className="flex items-center gap-2">
                <Input
                  value={draft}
                  maxLength={60}
                  autoFocus
                  placeholder="اسم الصنف الجديد"
                  aria-label="اسم الصنف الجديد"
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      addCategory();
                    }
                    if (event.key === "Escape") closeAdding();
                  }}
                />
                <Button
                  type="button"
                  size="sm"
                  disabled={draft.trim() === ""}
                  onClick={addCategory}
                >
                  إضافة
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label="إلغاء إضافة الصنف"
                  onClick={closeAdding}
                >
                  <X className="size-4" />
                </Button>
              </div>
            )}

            <FieldError message={error} />
          </div>
        );
      }}
    />
  );
}
