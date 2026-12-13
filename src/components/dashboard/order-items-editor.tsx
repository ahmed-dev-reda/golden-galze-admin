"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Trash2, X } from "lucide-react";

import { updateOrderItems } from "@/app/dashboard/orders/actions";
import { FieldError } from "@/components/forms/field-error";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { formatCurrency } from "@/lib/order-format";

export type OrderItemEditorProduct = {
  id: string;
  name: string;
  price: number;
  discountPrice: number | null;
  isAvailable: boolean;
  todayStock: number | null;
  /** The product was deleted from `donuts` but still exists on this order. */
  missing?: boolean;
};

export type OrderItemEditorItem = {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
};

type EditableRow = {
  key: string;
  productId: string;
  quantity: string;
};

const selectClass =
  "h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-2.5 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50";

function productPrice(product: OrderItemEditorProduct): number {
  return product.discountPrice !== null &&
    product.discountPrice > 0 &&
    product.discountPrice < product.price
    ? product.discountPrice
    : product.price;
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function OrderItemsEditor({
  orderId,
  items,
  products,
  deliveryFee,
  discountAmount = 0,
  canEdit,
  lockReason,
  stockWillChange,
}: {
  orderId: string;
  items: OrderItemEditorItem[];
  products: OrderItemEditorProduct[];
  deliveryFee: number;
  discountAmount?: number;
  canEdit: boolean;
  lockReason?: string;
  stockWillChange: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const keyRef = useRef(0);

  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [rows, setRows] = useState<EditableRow[]>([]);
  const [error, setError] = useState("");

  const initialByProduct = useMemo(
    () => new Map(items.map((item) => [item.productId, item])),
    [items],
  );
  const productById = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products],
  );

  function makeRow(productId: string, quantity: number | string): EditableRow {
    return {
      key: `row-${keyRef.current++}`,
      productId,
      quantity: String(quantity),
    };
  }

  function unitPriceOf(productId: string): number {
    // Keep the price the customer already paid for existing rows. Only a newly
    // added product uses today's effective price (discount included).
    const initial = initialByProduct.get(productId);
    if (initial) return initial.unitPrice;
    const product = productById.get(productId);
    return product ? productPrice(product) : 0;
  }

  const readOnlySubtotal = roundMoney(
    items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0),
  );

  const editingSubtotal = roundMoney(
    rows.reduce((sum, row) => {
      const quantity = Number(row.quantity);
      if (!Number.isFinite(quantity) || quantity <= 0) return sum;
      return sum + quantity * unitPriceOf(row.productId);
    }, 0),
  );

  function startEditing() {
    setRows(items.map((item) => makeRow(item.productId, item.quantity)));
    setError("");
    setIsEditing(true);
  }

  function cancelEditing() {
    setError("");
    setIsEditing(false);
  }

  function addRow() {
    const used = new Set(rows.map((row) => row.productId));
    const candidate = products.find(
      (product) => !product.missing && !used.has(product.id),
    );
    if (!candidate) {
      setError("كل المنتجات المتاحة مضافة بالفعل.");
      return;
    }
    setRows((current) => [...current, makeRow(candidate.id, 1)]);
    setError("");
  }

  function removeRow(key: string) {
    setRows((current) => current.filter((row) => row.key !== key));
    setError("");
  }

  function updateRow(key: string, patch: Partial<EditableRow>) {
    setRows((current) =>
      current.map((row) => (row.key === key ? { ...row, ...patch } : row)),
    );
    setError("");
  }

  function validateRows(): string | null {
    if (rows.length === 0) return "أضف منتجًا واحدًا على الأقل للطلب.";
    const seen = new Set<string>();
    for (const row of rows) {
      if (!row.productId) return "اختار منتجًا لكل صف.";
      if (seen.has(row.productId)) {
        return "نفس المنتج مكرر. عدّل كميته بدل إضافته مرتين.";
      }
      seen.add(row.productId);

      const quantity = Number(row.quantity);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
        return "الكمية لازم تكون رقم صحيح من 1 إلى 50.";
      }
    }
    return null;
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationError = validateRows();
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSaving(true);
    setError("");
    try {
      const result = await updateOrderItems(
        orderId,
        rows.map((row) => ({
          productId: row.productId,
          quantity: Number(row.quantity),
        })),
      );

      if (result.error) {
        setError(result.error);
        toast(result.error, "error");
        return;
      }

      if (result.warning) {
        toast(result.warning, "error");
      } else {
        toast("تم حفظ منتجات الطلب وتحديث الإجمالي.");
      }
      setIsEditing(false);
      router.refresh();
    } catch {
      const message = "تعذر حفظ التعديل، يرجى المحاولة مرة أخرى.";
      setError(message);
      toast(message, "error");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">المنتجات والكميات</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {isEditing
              ? "عدّل المنتجات والكميات، والإجمالي هيتحدّث تلقائيًا بعد الحفظ."
              : "كل تعديل هنا بيحدّث مجموع الطلب. تعديل طلب اليوم بيحدّث مخزون اليوم بالفرق."}
          </p>
        </div>
        {canEdit && !isEditing && (
          <Button type="button" size="sm" variant="outline" onClick={startEditing}>
            <Pencil aria-hidden="true" />
            تعديل المنتجات
          </Button>
        )}
        {isEditing && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={cancelEditing}
            disabled={isSaving}
          >
            <X aria-hidden="true" />
            إلغاء التعديل
          </Button>
        )}
      </div>

      {!canEdit && (
        <p className="mb-3 rounded-md border border-dashed bg-muted/30 p-3 text-sm text-muted-foreground">
          {lockReason ?? "لا يمكن تعديل منتجات هذا الطلب في حالته الحالية."}
        </p>
      )}

      {isEditing ? (
        <form className="space-y-4" onSubmit={onSubmit} noValidate>
          <div className="overflow-x-auto rounded-lg border">
            <Table className="min-w-[760px] text-right text-sm">
              <TableHeader>
                <TableRow>
                  <TableHead className="min-w-56">المنتج</TableHead>
                  <TableHead className="w-28">الكمية</TableHead>
                  <TableHead className="w-36">سعر القطعة</TableHead>
                  <TableHead className="w-36">الإجمالي</TableHead>
                  <TableHead className="w-16">حذف</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground">
                      لا توجد منتجات. أضف منتجًا واحدًا على الأقل.
                    </TableCell>
                  </TableRow>
                ) : (
                  rows.map((row) => {
                    const quantity = Number(row.quantity);
                    const lineTotal =
                      Number.isFinite(quantity) && quantity > 0
                        ? quantity * unitPriceOf(row.productId)
                        : 0;
                    return (
                      <TableRow key={row.key}>
                        <TableCell>
                          <select
                            className={selectClass}
                            value={row.productId}
                            disabled={isSaving}
                            aria-label="المنتج"
                            onChange={(event) =>
                              updateRow(row.key, {
                                productId: event.target.value,
                              })
                            }
                          >
                            {products.map((product) => {
                              const usedElsewhere = rows.some(
                                (other) =>
                                  other.key !== row.key &&
                                  other.productId === product.id,
                              );
                              return (
                                <option
                                  key={product.id}
                                  value={product.id}
                                  disabled={
                                    usedElsewhere ||
                                    (Boolean(product.missing) &&
                                      row.productId !== product.id)
                                  }
                                >
                                  {product.name}
                                  {product.missing
                                    ? " (منتج محذوف)"
                                    : product.isAvailable
                                      ? ""
                                      : " (غير متاح)"}
                                </option>
                              );
                            })}
                          </select>
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            min={1}
                            max={50}
                            step={1}
                            inputMode="numeric"
                            value={row.quantity}
                            disabled={isSaving}
                            aria-label="الكمية"
                            onChange={(event) =>
                              updateRow(row.key, {
                                quantity: event.target.value,
                              })
                            }
                          />
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {formatCurrency(unitPriceOf(row.productId))}
                        </TableCell>
                        <TableCell className="tabular-nums font-medium">
                          {formatCurrency(lineTotal)}
                        </TableCell>
                        <TableCell>
                          <Button
                            type="button"
                            size="icon-sm"
                            variant="destructive"
                            onClick={() => removeRow(row.key)}
                            disabled={isSaving}
                            aria-label="حذف المنتج"
                          >
                            <Trash2 aria-hidden="true" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={addRow}
              disabled={
                isSaving ||
                products.filter((product) => !product.missing).length === 0
              }
            >
              <Plus aria-hidden="true" />
              إضافة منتج
            </Button>

            {stockWillChange && (
              <p className="text-xs text-muted-foreground">
                مخزون اليوم هيتعدّل بالفرق بعد الحفظ.
              </p>
            )}
          </div>

          <div className="grid gap-2 rounded-lg border bg-muted/20 p-3 text-sm sm:ms-auto sm:max-w-xs">
            <div className="flex items-center justify-between gap-4">
              <span className="text-muted-foreground">المجموع الفرعي</span>
              <span className="font-semibold tabular-nums">
                {formatCurrency(editingSubtotal)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-muted-foreground">رسوم التوصيل</span>
              <span className="font-semibold tabular-nums">
                {formatCurrency(deliveryFee)}
              </span>
            </div>
            {discountAmount > 0 && (
              <div className="flex items-center justify-between gap-4">
                <span className="text-muted-foreground">الخصم</span>
                <span className="font-semibold tabular-nums text-emerald-700">
                  - {formatCurrency(discountAmount)}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between gap-4 border-t pt-2">
              <span className="font-semibold">إجمالي الطلب</span>
              <span className="font-bold tabular-nums">
                {formatCurrency(
                  Math.max(
                    0,
                    editingSubtotal + deliveryFee - discountAmount,
                  ),
                )}
              </span>
            </div>
          </div>

          <FieldError message={error} />

          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={isSaving}>
              {isSaving ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : null}
              حفظ التعديل
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={cancelEditing}
              disabled={isSaving}
            >
              إلغاء
            </Button>
          </div>
        </form>
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          لا توجد منتجات مسجلة لهذا الطلب.
        </p>
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border">
            <Table className="min-w-[420px] text-right text-sm">
              <TableHeader>
                <TableRow>
                  <TableHead>المنتج</TableHead>
                  <TableHead>الكمية</TableHead>
                  <TableHead>سعر القطعة</TableHead>
                  <TableHead>الإجمالي</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item, index) => (
                  <TableRow key={`${item.productId}-${index}`}>
                    <TableCell>{item.name}</TableCell>
                    <TableCell>{item.quantity}</TableCell>
                    <TableCell className="tabular-nums">
                      {formatCurrency(item.unitPrice)}
                    </TableCell>
                    <TableCell className="tabular-nums font-medium">
                      {formatCurrency(item.unitPrice * item.quantity)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="mt-4 grid gap-2 rounded-lg border bg-muted/20 p-3 text-sm sm:ms-auto sm:max-w-xs">
            <div className="flex items-center justify-between gap-4">
              <span className="text-muted-foreground">المجموع الفرعي</span>
              <span className="font-semibold tabular-nums">
                {formatCurrency(readOnlySubtotal)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-muted-foreground">رسوم التوصيل</span>
              <span className="font-semibold tabular-nums">
                {formatCurrency(deliveryFee)}
              </span>
            </div>
            {discountAmount > 0 && (
              <div className="flex items-center justify-between gap-4">
                <span className="text-muted-foreground">الخصم</span>
                <span className="font-semibold tabular-nums text-emerald-700">
                  - {formatCurrency(discountAmount)}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between gap-4 border-t pt-2">
              <span className="font-semibold">إجمالي الطلب</span>
              <span className="font-bold tabular-nums">
                {formatCurrency(
                  Math.max(
                    0,
                    readOnlySubtotal + deliveryFee - discountAmount,
                  ),
                )}
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
