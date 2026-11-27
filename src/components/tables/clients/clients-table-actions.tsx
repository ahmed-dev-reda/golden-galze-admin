"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, Check, Loader2 } from "lucide-react";
import { setCustomerBlocked } from "@/app/dashboard/clients/actions";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { Customer } from "./client-table";

export default function ClientsTableActions({
  customer,
}: {
  customer: Customer;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function onBlockStatusChange() {
    if (pending) return;

    setPending(true);
    setError("");

    try {
      const result = await setCustomerBlocked(
        customer.id,
        !customer.is_blocked,
      );
      if (result.error) {
        setError(result.error);
        toast(result.error, "error");
        return;
      }

      setOpen(false);
      toast(
        customer.is_blocked
          ? "تم إلغاء حظر العميل بنجاح."
          : "تم حظر العميل بنجاح.",
      );
      router.refresh();
    } catch {
      const message = "تعذر تحديث حالة العميل، يرجى المحاولة مرة أخرى.";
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
        size="sm"
        variant={customer.is_blocked ? "outline" : "destructive"}
        onClick={() => {
          setError("");
          setOpen(true);
        }}
      >
        {customer.is_blocked ? "إلغاء الحظر" : "حظر العميل"}
      </Button>

      <Sheet
        open={open}
        onOpenChange={(nextOpen) => {
          if (pending) return;
          setOpen(nextOpen);
          if (!nextOpen) setError("");
        }}
      >
        <SheetContent
          side="left"
          dir="rtl"
          showCloseButton={!pending}
          onEscapeKeyDown={(event) => {
            if (pending) event.preventDefault();
          }}
          onInteractOutside={(event) => {
            if (pending) event.preventDefault();
          }}
        >
          <SheetHeader>
            <SheetTitle>
              {customer.is_blocked ? "إلغاء حظر العميل" : "حظر العميل"}
            </SheetTitle>
            <SheetDescription>
              إدارة حالة حظر العميل المحدد.
            </SheetDescription>
          </SheetHeader>

          <div className="space-y-3 px-4">
            <p>
              <span className="text-muted-foreground">العميل: </span>
              {customer.name}
            </p>
            <p>
              <span className="text-muted-foreground">الهاتف: </span>
              {customer.phone}
            </p>
            <p>
              <span className="text-muted-foreground">الحالة الحالية: </span>
              {customer.is_blocked ? "محظور" : "نشط"}
            </p>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
          </div>

          <div className="mt-auto flex justify-end p-4">
            <Button
              type="button"
              variant={customer.is_blocked ? "default" : "destructive"}
              disabled={pending}
              onClick={() => void onBlockStatusChange()}
            >
              {pending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  جارٍ التحديث...
                </>
              ) : customer.is_blocked ? (
                <>
                  <Check className="size-4" aria-hidden="true" />
                  إلغاء الحظر
                </>
              ) : (
                <>
                  <Ban className="size-4" aria-hidden="true" />
                  تأكيد الحظر
                </>
              )}
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}