"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Trash2 } from "lucide-react";
import { DropdownMenuContent, DropdownMenuItem } from "../../ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function ProductTableActions({
  productId,
  onDeleteProduct,
  onEditProduct,
}: {
  productId: string;
  onDeleteProduct: (productId: string) => Promise<{ error?: string }>;
  onEditProduct: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, setPending] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [error, setError] = useState("");

  async function onDelete() {
    if (pending) return;

    setPending(true);
    setError("");

    try {
      const result = await onDeleteProduct(productId);
      if (result.error) {
        setError(result.error);
        toast(result.error, "error");
        return;
      }

      setDeleteDialogOpen(false);
      toast("تم حذف المنتج بنجاح.");
      router.refresh();
    } catch {
      const message = "تعذر حذف المنتج، يرجى المحاولة مرة أخرى.";
      setError(message);
      toast(message, "error");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          onSelect={onEditProduct}
          className="cursor-pointer"
        >
          <Pencil className="ml-2 size-4" />
          تعديل
        </DropdownMenuItem>

        <DropdownMenuItem
          variant="destructive"
          onSelect={() => {
            setError("");
            setDeleteDialogOpen(true);
          }}
          className="cursor-pointer"
        >
          <Trash2 className="ml-2 size-4" />
          حذف
        </DropdownMenuItem>
      </DropdownMenuContent>

      <Dialog
        open={deleteDialogOpen}
        onOpenChange={(open) => {
          if (pending) return;
          setDeleteDialogOpen(open);
          if (!open) setError("");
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
            <DialogTitle>تأكيد حذف المنتج</DialogTitle>
            <DialogDescription>
              هل أنت متأكد من حذف هذا المنتج نهائيًا؟ لا يمكن التراجع عن هذا
              الإجراء.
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
              onClick={() => setDeleteDialogOpen(false)}
            >
              إلغاء
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={pending}
              onClick={() => void onDelete()}
            >
              {pending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  جارٍ الحذف...
                </>
              ) : (
                <>
                  <Trash2 className="size-4" aria-hidden="true" />
                  حذف المنتج
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
