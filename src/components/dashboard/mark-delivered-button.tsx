"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCheck, Loader2 } from "lucide-react";

import { updateOrderStatus } from "@/app/dashboard/orders/actions";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

export function MarkDeliveredButton({
  orderId,
  status,
}: {
  orderId: string;
  status: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [done, setDone] = useState(status === "DELIVERED");

  if (done) {
    return (
      <span className="text-xs font-semibold text-emerald-700">
        تم التوصيل
      </span>
    );
  }

  function markDelivered() {
    if (pending) return;
    startTransition(async () => {
      const result = await updateOrderStatus(orderId, "DELIVERED");
      if (result.error) {
        toast(result.error, "error");
        return;
      }
      setDone(true);
      toast("تم تغيير حالة الطلب إلى تم التوصيل.");
      router.refresh();
    });
  }

  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      disabled={pending}
      onClick={markDelivered}
    >
      {pending ? (
        <Loader2 className="size-4 animate-spin" />
      ) : (
        <CheckCheck className="size-4" />
      )}
      تم التوصيل
    </Button>
  );
}
