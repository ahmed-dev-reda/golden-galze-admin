"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";

import {
  deleteDiscountCode,
  setDiscountCodeActive,
} from "@/app/dashboard/discounts/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import {
  DISCOUNT_TYPE_LABELS,
  type DiscountCode,
} from "@/lib/discount-codes";

const formatPrice = (value: number) =>
  new Intl.NumberFormat("ar-EG", {
    style: "currency",
    currency: "EGP",
    maximumFractionDigits: 2,
  }).format(value);

const formatPercent = (value: number) =>
  `${new Intl.NumberFormat("ar-EG", {
    maximumFractionDigits: 2,
  }).format(value)}%`;

function discountValueLabel(code: DiscountCode) {
  if (code.discount_type === "free_shipping") return "توصيل مجاني";
  if (code.discount_type === "percentage") {
    return formatPercent(code.discount_value ?? 0);
  }
  return formatPrice(code.discount_value ?? 0);
}

export default function DiscountCodesTable({
  codes,
}: {
  codes: DiscountCode[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [rows, setRows] = useState(codes);
  const [syncedCodes, setSyncedCodes] = useState(codes);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<DiscountCode | null>(null);
  const [deletePending, setDeletePending] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Reset the local copy when fresh codes arrive from the server. Adjusting
  // state during render avoids an extra effect render (see React docs).
  if (codes !== syncedCodes) {
    setSyncedCodes(codes);
    setRows(codes);
  }

  async function toggleActive(code: DiscountCode, isActive: boolean) {
    if (pendingId) return;

    const previous = code.is_active;
    setPendingId(code.id);
    setRows((current) =>
      current.map((row) =>
        row.id === code.id ? { ...row, is_active: isActive } : row,
      ),
    );

    try {
      const result = await setDiscountCodeActive(code.id, isActive);
      if (result.error) {
        setRows((current) =>
          current.map((row) =>
            row.id === code.id ? { ...row, is_active: previous } : row,
          ),
        );
        toast(result.error, "error");
        return;
      }

      toast(isActive ? "تم تفعيل الكود." : "تم إيقاف الكود.");
    } catch {
      setRows((current) =>
        current.map((row) =>
          row.id === code.id ? { ...row, is_active: previous } : row,
        ),
      );
      toast("تعذر تحديث حالة الكود، يرجى المحاولة مرة أخرى.", "error");
    } finally {
      setPendingId(null);
    }
  }

  async function confirmDelete() {
    if (!deleting || deletePending) return;

    setDeletePending(true);
    setDeleteError("");
    try {
      const result = await deleteDiscountCode(deleting.id);
      if (result.error) {
        setDeleteError(result.error);
        toast(result.error, "error");
        return;
      }

      setRows((current) =>
        current.filter((row) => row.id !== deleting.id),
      );
      toast(`تم حذف كود الخصم «${deleting.code}».`);
      setDeleting(null);
      router.refresh();
    } catch {
      const message = "تعذر حذف كود الخصم، يرجى المحاولة مرة أخرى.";
      setDeleteError(message);
      toast(message, "error");
    } finally {
      setDeletePending(false);
    }
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">الأكواد الحالية</h2>
        <span className="text-xs text-muted-foreground">
          {rows.length} كود
        </span>
      </div>

      <div className="overflow-x-auto rounded-xl border">
        <Table className="min-w-lg">
          <TableHeader>
            <TableRow>
              <TableHead className="text-right">الكود</TableHead>
              <TableHead className="text-right">نوع الخصم</TableHead>
              <TableHead className="text-right">قيمة الخصم</TableHead>
              <TableHead className="text-right">
                الحد الأدنى للسلة
              </TableHead>
              <TableHead className="text-right">الحد الأقصى للخصم</TableHead>
              <TableHead className="text-right">مفعّل</TableHead>
              <TableHead className="text-left">الإجراءات</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {rows.length > 0 ? (
              rows.map((code) => (
                <TableRow key={code.id}>
                  <TableCell>
                    <span
                      dir="ltr"
                      className="inline-block font-mono text-sm font-semibold"
                    >
                      {code.code}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">
                      {DISCOUNT_TYPE_LABELS[code.discount_type]}
                    </Badge>
                  </TableCell>
                  <TableCell>{discountValueLabel(code)}</TableCell>
                  <TableCell>
                    {code.min_cart_value > 0 ? (
                      formatPrice(code.min_cart_value)
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        بدون حد أدنى
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    {code.discount_type === "free_shipping" ? (
                      <span className="text-xs text-muted-foreground">—</span>
                    ) : code.max_discount !== null ? (
                      formatPrice(code.max_discount)
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        بدون حد أقصى
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={code.is_active}
                      disabled={pendingId === code.id}
                      aria-label={
                        code.is_active
                          ? `إيقاف كود ${code.code}`
                          : `تفعيل كود ${code.code}`
                      }
                      onCheckedChange={(checked) =>
                        void toggleActive(code, checked)
                      }
                    />
                  </TableCell>
                  <TableCell className="text-left">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      aria-label={`حذف كود ${code.code}`}
                      title={`حذف كود ${code.code}`}
                      disabled={deletePending}
                      onClick={() => {
                        setDeleteError("");
                        setDeleting(code);
                      }}
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="py-8 text-center text-sm text-muted-foreground"
                >
                  لسه مفيش أكواد خصم. أضف أول كود من الفورم فوق.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog
        open={deleting !== null}
        onOpenChange={(value) => {
          if (deletePending) return;
          if (!value) {
            setDeleting(null);
            setDeleteError("");
          }
        }}
      >
        <DialogContent
          dir="rtl"
          showCloseButton={!deletePending}
          onEscapeKeyDown={(event) => {
            if (deletePending) event.preventDefault();
          }}
          onInteractOutside={(event) => {
            if (deletePending) event.preventDefault();
          }}
        >
          <DialogHeader>
            <DialogTitle>تأكيد حذف كود الخصم</DialogTitle>
            <DialogDescription>
              هيتم حذف الكود «{deleting?.code}» نهائيًا، ومش هيتقبل في السلة
              تاني. لا يمكن التراجع عن هذا الإجراء.
            </DialogDescription>
          </DialogHeader>

          {deleteError && (
            <p role="alert" className="text-sm text-destructive">
              {deleteError}
            </p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={deletePending}
              onClick={() => setDeleting(null)}
            >
              إلغاء
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deletePending}
              onClick={() => void confirmDelete()}
            >
              {deletePending ? (
                <>
                  <Loader2
                    className="size-4 animate-spin"
                    aria-hidden="true"
                  />
                  جارٍ الحذف...
                </>
              ) : (
                <>
                  <Trash2 className="size-4" aria-hidden="true" />
                  حذف الكود
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
