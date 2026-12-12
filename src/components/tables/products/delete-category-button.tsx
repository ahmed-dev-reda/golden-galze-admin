"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";

import { deleteProductCategory } from "@/app/dashboard/products/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";

/**
 * Deletes a product category from the table without opening the edit form.
 * Categories are free text on each product, so this removes the category from
 * every product that uses it; the products themselves are kept.
 */
export function DeleteCategoryButton({ category }: { category: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function confirmDelete() {
    if (pending) return;

    setPending(true);
    setError("");
    try {
      const result = await deleteProductCategory(category);
      if (result.error) {
        setError(result.error);
        toast(result.error, "error");
        return;
      }

      toast(
        `تم حذف الصنف «${category}» من ${result.deleted ?? 0} منتج. المنتجات اتحفظت بدون صنف.`,
      );
      setOpen(false);
      router.refresh();
    } catch {
      const message = "تعذر حذف الصنف، يرجى المحاولة مرة أخرى.";
      setError(message);
      toast(message, "error");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-7 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
        aria-label={`حذف الصنف ${category}`}
        title={`حذف الصنف ${category}`}
        onClick={() => {
          setError("");
          setOpen(true);
        }}
      >
        <Trash2 className="size-3.5" aria-hidden="true" />
      </Button>

      <Dialog
        open={open}
        onOpenChange={(value) => {
          if (pending) return;
          setOpen(value);
          if (!value) setError("");
        }}
      >
        <DialogContent
          dir="rtl"
          showCloseButton={!pending}
          onEscapeKeyDown={(event) => {
            if (pending) event.preventDefault();
          }}
          onInteractOutside={(event) => {
            if (pending) event.preventDefault();
          }}
        >
          <DialogHeader>
            <DialogTitle>تأكيد حذف الصنف</DialogTitle>
            <DialogDescription>
              هيتم حذف الصنف «{category}» من كل المنتجات اللي بتستخدمه. المنتجات
              نفسها هتفضل موجودة، لكن من غير صنف. لا يمكن التراجع عن هذا الإجراء.
            </DialogDescription>
          </DialogHeader>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => setOpen(false)}
            >
              إلغاء
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={pending}
              onClick={() => void confirmDelete()}
            >
              {pending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  جارٍ الحذف...
                </>
              ) : (
                <>
                  <Trash2 className="size-4" aria-hidden="true" />
                  حذف الصنف
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
