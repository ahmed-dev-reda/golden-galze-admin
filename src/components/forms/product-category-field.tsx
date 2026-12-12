"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Controller,
  type Control,
  type FieldValues,
  type Path,
} from "react-hook-form";
import { Loader2, Plus, Trash2, X } from "lucide-react";

import { deleteProductCategory } from "@/app/dashboard/products/actions";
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
import { useToast } from "@/components/ui/toast";

import { FieldError } from "./field-error";

type Props<T extends FieldValues & { category: string }> = {
  control: Control<T>;
  id: string;
  /** Categories already used by products. */
  options: string[];
  error?: string;
};

/**
 * The product category picker. Known categories are offered in a select, and
 * "صنف جديد" reveals an input so any new category can be added on the spot.
 * Deleting a category removes it from every product that uses it.
 */
export function ProductCategoryField<T extends FieldValues & { category: string }>({
  control,
  id,
  options,
  error,
}: Props<T>) {
  const router = useRouter();
  const { toast } = useToast();
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const [addedOptions, setAddedOptions] = useState<string[]>([]);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const allOptions = Array.from(new Set([...options, ...addedOptions]));

  return (
    <Controller
      control={control}
      name={"category" as Path<T>}
      render={({ field }) => {
        const rawValue: unknown = field.value;
        const selected = typeof rawValue === "string" ? rawValue : "";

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

        function resetDelete() {
          setConfirmingDelete(false);
          setDeleteError("");
        }

        async function confirmDelete() {
          if (deleting) return;
          const category = selected.trim();
          if (!category) return;

          setDeleting(true);
          setDeleteError("");
          try {
            const result = await deleteProductCategory(category);
            if (result.error) {
              setDeleteError(result.error);
              toast(result.error, "error");
              return;
            }

            toast(
              `تم حذف الصنف «${category}» من ${result.deleted ?? 0} منتج. المنتجات اتحفظت بدون صنف.`,
            );
            field.onChange("");
            resetDelete();
            router.refresh();
          } catch {
            const message = "تعذر حذف الصنف، يرجى المحاولة مرة أخرى.";
            setDeleteError(message);
            toast(message, "error");
          } finally {
            setDeleting(false);
          }
        }

        return (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor={id}>الصنف</Label>
              <div className="flex items-center gap-1">
                {selected.trim() && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                    aria-label={`حذف الصنف ${selected}`}
                    disabled={deleting}
                    onClick={() => {
                      setAdding(false);
                      setDeleteError("");
                      setConfirmingDelete(true);
                    }}
                  >
                    <Trash2 className="size-3.5" />
                    حذف الصنف
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={() => {
                    resetDelete();
                    setAdding((current) => !current);
                  }}
                >
                  <Plus className="size-3.5" />
                  صنف جديد
                </Button>
              </div>
            </div>

            <Select
              dir="rtl"
              value={selected}
              onValueChange={(value) => {
                resetDelete();
                field.onChange(value);
              }}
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

            {confirmingDelete && selected.trim() && (
              <div className="space-y-2 rounded-md border border-destructive/40 bg-destructive/5 p-3">
                <p className="text-xs leading-5 text-destructive">
                  هيتم حذف الصنف «{selected}» من كل المنتجات اللي بتستخدمه.
                  المنتجات نفسها هتفضل موجودة، لكن من غير صنف.
                </p>
                {deleteError && (
                  <p role="alert" className="text-xs text-destructive">
                    {deleteError}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    disabled={deleting}
                    onClick={() => void confirmDelete()}
                  >
                    {deleting ? (
                      <Loader2
                        className="size-4 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <Trash2 className="size-4" aria-hidden="true" />
                    )}
                    تأكيد حذف الصنف
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={deleting}
                    onClick={resetDelete}
                  >
                    إلغاء
                  </Button>
                </div>
              </div>
            )}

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
