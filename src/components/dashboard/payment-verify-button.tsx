"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, Loader2 } from "lucide-react";

import { verifyOrderPayment } from "@/app/dashboard/orders/actions";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

export function PaymentVerifyButton({
  orderId,
  method,
  hasProof,
  status,
  compact = false,
}: {
  orderId: string;
  method: string;
  hasProof: boolean;
  status: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [verified, setVerified] = useState(
    status === "VERIFIED" || status === "PAID",
  );

  if (method !== "instapay") return null;

  if (verified) {
    return (
      <span className="text-xs font-semibold text-emerald-700">
        تم التحقق من الدفع
      </span>
    );
  }

  function confirm() {
    if (pending || !hasProof) return;
    startTransition(async () => {
      const result = await verifyOrderPayment(orderId);
      if (result.error) {
        toast(result.error, "error");
        return;
      }
      setVerified(true);
      toast("تم تسجيل التحقق من الدفع بنجاح.");
      router.refresh();
    });
  }

  return (
    <Button
      type="button"
      size={compact ? "sm" : "default"}
      variant="outline"
      disabled={pending || !hasProof}
      title={!hasProof ? "بانتظار رفع إثبات التحويل" : undefined}
      onClick={confirm}
    >
      {pending ? (
        <Loader2 className="size-4 animate-spin" />
      ) : (
        <BadgeCheck className="size-4" />
      )}
      تأكيد الدفع
    </Button>
  );
}
